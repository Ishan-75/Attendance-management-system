import time
from collections import defaultdict
from typing import Dict, List
from fastapi import HTTPException, Request, status
from app.core.config import settings

# In-memory sliding window rate limiter
# Key: client_ip -> list of timestamps
_rate_limit_store: Dict[str, List[float]] = defaultdict(list)


def check_auth_rate_limit(request: Request) -> None:
    """
    Check rate limit for sensitive auth endpoints (login, forgot-password, reset-password).
    Extracts real client IP using proxy headers (X-Forwarded-For, X-Real-IP)
    to prevent shared proxy IP rate limit starvation in hosted cloud environments.
    """
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    elif request.headers.get("X-Real-IP"):
        client_ip = request.headers.get("X-Real-IP").strip()
    elif request.client:
        client_ip = request.client.host
    else:
        client_ip = "unknown"

    now = time.time()
    window = settings.AUTH_RATE_LIMIT_WINDOW_SECONDS
    max_requests = max(30, settings.AUTH_RATE_LIMIT_MAX_REQUESTS)

    # Clean old requests outside window
    timestamps = _rate_limit_store[client_ip]
    _rate_limit_store[client_ip] = [ts for ts in timestamps if now - ts < window]

    if len(_rate_limit_store[client_ip]) >= max_requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many authentication requests. Please wait a minute and try again."
        )

    _rate_limit_store[client_ip].append(now)


def reset_rate_limit_store():
    """Helper for testing purposes."""
    _rate_limit_store.clear()
