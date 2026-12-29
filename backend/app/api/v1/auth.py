from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    EmailVerificationRequest
)
from app.schemas.user import UserResponse, serialize_user_response
from app.schemas.common import APIResponse
from app.services.auth_service import AuthService
from app.services.audit_service import AuditService
from app.core.config import settings
from app.core.security import decode_access_token
from app.core.rate_limit import check_auth_rate_limit, check_refresh_rate_limit
from app.api.v1.deps import (
    bearer_scheme,
    get_current_user,
    get_client_ip,
    get_user_agent,
    verify_cookie_origin,
)
from app.models.audit_log import AuditAction
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _is_secure_cookie(request: Request) -> bool:
    """
    Use Secure cookies always in production or over HTTPS.
    Only allows non-Secure cookies on plain HTTP development/test requests.
    """
    if settings.REFRESH_COOKIE_SECURE is not None:
        return bool(settings.REFRESH_COOKIE_SECURE)
    if settings.ENVIRONMENT.strip().lower() == "production":
        return True
    forwarded_proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    if forwarded_proto == "https":
        return True
    return request.url.scheme == "https"


def _set_refresh_cookie(response: Response, request: Request, raw_token: str) -> None:
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=raw_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=_is_secure_cookie(request),
        samesite="lax",
        path=settings.REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response, request: Request) -> None:
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        path=settings.REFRESH_COOKIE_PATH,
        httponly=True,
        secure=_is_secure_cookie(request),
        samesite="lax",
    )


@router.post("/login", response_model=APIResponse[TokenResponse])
def login(
    request: Request,
    response: Response,
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    check_auth_rate_limit(request)
    ip = get_client_ip(request)
    ua = get_user_agent(request)
    user, access_token, raw_refresh = AuthService.authenticate_user(
        db, login_data, ip_address=ip, user_agent=ua
    )
    _set_refresh_cookie(response, request, raw_refresh)

    return APIResponse(
        success=True,
        message="Login successful",
        data=TokenResponse(
            access_token=access_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=serialize_user_response(user)
        )
    )


@router.post("/refresh", response_model=APIResponse[TokenResponse])
def refresh_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """
    Rotate the HttpOnly refresh cookie and return a fresh short-lived (15-min) access token.
    Protected by Origin verification, reuse detection, and dedicated rate limiting.
    """
    check_refresh_rate_limit(request)
    verify_cookie_origin(request, require_header=True)

    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if not raw_refresh:
        err_resp = JSONResponse(
            status_code=401,
            content={"success": False, "message": "Refresh session not found. Please log in."},
        )
        _clear_refresh_cookie(err_resp, request)
        return err_resp

    ip = get_client_ip(request)
    ua = get_user_agent(request)
    try:
        user, new_access, new_raw_refresh = AuthService.rotate_refresh_token(
            db, raw_refresh, ip_address=ip, user_agent=ua
        )
    except HTTPException as exc:
        err_resp = JSONResponse(
            status_code=exc.status_code,
            content={"success": False, "message": str(exc.detail)},
        )
        if exc.status_code in (401, 403):
            _clear_refresh_cookie(err_resp, request)
        return err_resp

    _set_refresh_cookie(response, request, new_raw_refresh)
    return APIResponse(
        success=True,
        message="Token refreshed",
        data=TokenResponse(
            access_token=new_access,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=serialize_user_response(user),
        ),
    )


@router.get("/me", response_model=APIResponse[UserResponse])
def get_me(current_user: User = Depends(get_current_user)):
    return APIResponse(
        success=True,
        message="Current user profile",
        data=serialize_user_response(current_user)
    )


@router.post("/verify-email", response_model=APIResponse[bool])
def verify_email(
    request: Request,
    verify_data: EmailVerificationRequest,
    db: Session = Depends(get_db)
):
    check_auth_rate_limit(request)
    AuthService.verify_email(db, verify_data.token)
    return APIResponse(success=True, message="Email verified successfully", data=True)


@router.post("/forgot-password", response_model=APIResponse[bool])
def forgot_password(
    request: Request,
    forgot_data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    check_auth_rate_limit(request)
    AuthService.initiate_forgot_password(db, forgot_data.email)
    return APIResponse(
        success=True,
        message="If this email is registered, password reset instructions have been sent.",
        data=True
    )


@router.post("/reset-password", response_model=APIResponse[bool])
def reset_password(
    request: Request,
    reset_data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    check_auth_rate_limit(request)
    ip = get_client_ip(request)
    AuthService.reset_password(db, reset_data, ip_address=ip)
    return APIResponse(success=True, message="Password reset successfully. You can now log in.", data=True)


@router.post("/change-password", response_model=APIResponse[bool])
def change_password(
    request: Request,
    response: Response,
    change_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_auth_rate_limit(request)
    ip = get_client_ip(request)
    AuthService.change_password(db, current_user, change_data, ip_address=ip)
    _clear_refresh_cookie(response, request)
    return APIResponse(
        success=True,
        message="Password updated successfully. Please sign in again with your new password.",
        data=True
    )


@router.post("/logout", response_model=APIResponse[bool])
def logout(
    request: Request,
    response: Response,
    auth: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    """Revoke refresh & active access tokens and clear the HttpOnly refresh cookie."""
    has_cookie = settings.REFRESH_COOKIE_NAME in request.cookies
    verify_cookie_origin(request, require_header=has_cookie)

    user: Optional[User] = None
    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if raw_refresh:
        user = AuthService.get_user_from_refresh_token(db, raw_refresh)

    if user is None and auth and auth.credentials:
        payload = decode_access_token(auth.credentials)
        if payload and payload.get("sub"):
            user = db.query(User).filter(User.id == int(payload["sub"])).first()

    if user is not None:
        AuthService.revoke_all_user_tokens(db, user, reason="LOGOUT")
        AuditService.log(
            db,
            action=AuditAction.LOGOUT,
            description=f"User {user.username} logged out and revoked active sessions",
            user_id=user.id,
            entity_type="User",
            entity_id=str(user.id),
            ip_address=get_client_ip(request),
            user_agent=get_user_agent(request),
        )
        db.commit()

    _clear_refresh_cookie(response, request)
    return APIResponse(success=True, message="Logged out successfully", data=True)
