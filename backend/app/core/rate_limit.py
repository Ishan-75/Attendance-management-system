import time
from collections import defaultdict
from typing import Dict, List
from fastapi import HTTPException, Request, status
from app.core.config import settings

# In-memory sliding window rate limiter
# Key: client_ip -> list of timestamps
_rate_limit_store: Dict[str, List[float]] = defaultdict(list)


def _get_client_ip_key(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.headers.get("X-Real-IP"):
        return request.headers.get("X-Real-IP").strip()
    if request.client:
        return request.client.host
    return "unknown"


def _check_bucket(key: str, max_requests: int, window_seconds: int, detail: str) -> None:
    now = time.time()
    timestamps = _rate_limit_store[key]
    _rate_limit_store[key] = [ts for ts in timestamps if now - ts < window_seconds]

    if len(_rate_limit_store[key]) >= max(1, max_requests):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail,
        )

    _rate_limit_store[key].append(now)


def check_auth_rate_limit(request: Request) -> None:
    """
    Check rate limit for sensitive auth endpoints (login, forgot-password, reset-password).
    Extracts real client IP using proxy headers (X-Forwarded-For, X-Real-IP)
    to prevent shared proxy IP rate limit starvation in hosted cloud environments.
    """
    client_ip = _get_client_ip_key(request)
    _check_bucket(
        key=f"auth:{client_ip}",
        max_requests=settings.AUTH_RATE_LIMIT_MAX_REQUESTS,
        window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
        detail="Too many authentication requests. Please wait a minute and try again.",
    )


def check_refresh_rate_limit(request: Request) -> None:
    """Separate sliding-window limit for cookie token refresh calls."""
    client_ip = _get_client_ip_key(request)
    _check_bucket(
        key=f"refresh:{client_ip}",
        max_requests=settings.REFRESH_RATE_LIMIT_MAX_REQUESTS,
        window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
        detail="Too many session refresh requests. Please wait a moment and try again.",
    )


def reset_rate_limit_store():
    """Helper for testing purposes."""
    _rate_limit_store.clear()
