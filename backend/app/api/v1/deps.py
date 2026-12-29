from typing import Optional
from urllib.parse import urlsplit
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.session import get_db
from app.core.security import decode_access_token
from app.models.employee import Employee
from app.models.user import User, UserRole

# Reusable HTTP Bearer auth scheme
bearer_scheme = HTTPBearer(auto_error=False)


def get_client_ip(request: Request) -> Optional[str]:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None


def get_user_agent(request: Request) -> Optional[str]:
    return request.headers.get("User-Agent")


def get_current_user(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> User:
    """Validate Bearer JWT and return current active user."""
    if not auth or not auth.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is missing. Please log in.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    payload = decode_access_token(auth.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token claims.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user account has been deactivated."
        )

    token_tv = payload.get("tv")
    if token_tv is None or int(token_tv) != int(user.token_version or 0):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been invalidated. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return user


def _extract_request_origin(request: Request) -> Optional[str]:
    """Return normalized scheme://netloc from Origin (preferred) or Referer header."""
    raw_origin = request.headers.get("Origin")
    if raw_origin is not None:
        cleaned = raw_origin.strip()
        if not cleaned:
            return None
        if cleaned.lower() == "null":
            return "null"
        parts = urlsplit(cleaned)
        if not parts.scheme or not parts.netloc:
            return "null"
        return f"{parts.scheme.lower()}://{parts.netloc.lower()}"

    referer = request.headers.get("Referer")
    if referer:
        parts = urlsplit(referer.strip())
        if parts.scheme and parts.netloc:
            return f"{parts.scheme.lower()}://{parts.netloc.lower()}"
    return None


def verify_cookie_origin(request: Request, require_header: bool = True) -> None:
    """
    Validate Origin/Referer on cookie-authenticated auth endpoints to block CSRF.
    """
    origin = _extract_request_origin(request)
    if origin is None:
        if require_header:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing Origin header for cookie-authenticated request.",
            )
        return

    if origin == "null" or origin not in settings.allowed_cookie_origins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Untrusted request origin.",
        )


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure current user has ADMIN role."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required for this operation."
        )
    return current_user


def require_manager(current_user: User = Depends(get_current_user)) -> User:
    """Ensure current user has MANAGER or ADMIN role."""
    if current_user.role not in (UserRole.ADMIN, UserRole.MANAGER):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Manager or Administrator privileges required."
        )
    return current_user


def require_any_role(current_user: User = Depends(get_current_user)) -> User:
    """Ensure current user has a valid ShiftHorizon AMS role (ADMIN, MANAGER, or EMPLOYEE)."""
    if current_user.role not in (UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account role does not have access to this resource."
        )
    return current_user


def get_linked_employee(db: Session, user: User) -> Optional[Employee]:
    """Return the active (non-deleted) Employee record linked to the given User, or None."""
    return db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted_at.is_(None),
    ).first()


def assert_manager_not_self(user: User, employee: Optional[Employee], action_label: str) -> None:
    """
    Prevent MANAGER accounts from acting on their own linked employee record
    (marking/correcting own attendance, approving/rejecting own leave, resolving own sync conflict).
    ADMIN accounts are explicitly allowed to act on their own record.
    """
    if user.role == UserRole.MANAGER and employee is not None and employee.user_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Managers cannot {action_label} their own record. Please ask an Administrator."
        )
