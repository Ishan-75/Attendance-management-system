from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple
import uuid
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from fastapi import HTTPException, status
from app.models.user import User, UserRole
from app.models.refresh_token import RefreshToken
from app.models.audit_log import AuditAction
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    generate_refresh_token,
    hash_refresh_token,
    generate_secure_token,
)
from app.core.config import settings
from app.services.audit_service import AuditService
from app.services.email_service import EmailService
from app.schemas.auth import LoginRequest, ChangePasswordRequest, ResetPasswordRequest
from app.schemas.user import UserCreate


def ensure_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Helper to ensure datetime is timezone-aware UTC for safe comparisons."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class AuthService:
    @staticmethod
    def issue_refresh_token(
        db: Session,
        user: User,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        family_id: Optional[str] = None,
    ) -> Tuple[str, RefreshToken]:
        """Create a new hashed refresh token row with sliding 90-day inactivity expiry."""
        now = datetime.now(timezone.utc)
        raw_token = generate_refresh_token()
        row = RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(raw_token),
            family_id=family_id or uuid.uuid4().hex,
            expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
            created_at=now,
            ip_address=(ip_address or "")[:64] or None,
            user_agent=(user_agent or "")[:255] or None,
        )
        db.add(row)
        db.flush()
        return raw_token, row

    @staticmethod
    def revoke_family(db: Session, family_id: str, reason: str = "REUSE_DETECTED") -> int:
        now = datetime.now(timezone.utc)
        updated = (
            db.query(RefreshToken)
            .filter(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
            .update(
                {RefreshToken.revoked_at: now, RefreshToken.revoked_reason: reason},
                synchronize_session=False,
            )
        )
        return updated

    @staticmethod
    def revoke_all_user_tokens(
        db: Session,
        user: User,
        reason: str = "REVOKED",
        bump_token_version: bool = True,
    ) -> int:
        """Revoke every active refresh token for a user and optionally invalidate active access JWTs."""
        now = datetime.now(timezone.utc)
        updated = (
            db.query(RefreshToken)
            .filter(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
            .update(
                {RefreshToken.revoked_at: now, RefreshToken.revoked_reason: reason},
                synchronize_session=False,
            )
        )
        if bump_token_version:
            user.token_version = int(user.token_version or 0) + 1
        return updated

    @staticmethod
    def get_user_from_refresh_token(db: Session, raw_token: str) -> Optional[User]:
        """Resolve a user from a refresh token (used by logout when access JWT has expired)."""
        if not raw_token:
            return None
        row = (
            db.query(RefreshToken)
            .filter(RefreshToken.token_hash == hash_refresh_token(raw_token))
            .first()
        )
        if not row:
            return None
        return db.query(User).filter(User.id == row.user_id).first()

    @staticmethod
    def rotate_refresh_token(
        db: Session,
        raw_token: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Tuple[User, str, str]:
        """
        Rotate a refresh token atomically:
        - Detects reuse of an already-rotated token and revokes the entire token family + bumps token_version.
        - Enforces 90-day sliding inactivity expiration.
        - Rejects deactivated or missing accounts.
        Returns (user, new_access_token, new_raw_refresh_token).
        """
        now = datetime.now(timezone.utc)
        token_hash = hash_refresh_token(raw_token)
        row = db.query(RefreshToken).filter(RefreshToken.token_hash == token_hash).first()

        if not row:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token. Please log in again.",
            )

        user = db.query(User).filter(User.id == row.user_id).first()

        if row.revoked_at is not None:
            if row.replaced_by_id is not None:
                # Replaying a rotated token indicates possible token theft — revoke whole family
                AuthService.revoke_family(db, row.family_id, reason="REUSE_DETECTED")
                if user is not None:
                    user.token_version = int(user.token_version or 0) + 1
                AuditService.log(
                    db,
                    action="REFRESH_TOKEN_REUSE",
                    description=f"Detected refresh token reuse for user_id={row.user_id}; revoked family {row.family_id[:8]}",
                    user_id=user.id if user else None,
                    entity_type="User",
                    entity_id=str(row.user_id),
                    ip_address=ip_address,
                    user_agent=user_agent,
                )
                db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been revoked. Please log in again.",
            )

        expires_at = ensure_utc(row.expires_at)
        if not expires_at or expires_at <= now:
            row.revoked_at = now
            row.revoked_reason = "EXPIRED"
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired due to inactivity. Please log in again.",
            )

        if not user:
            AuthService.revoke_family(db, row.family_id, reason="USER_DELETED")
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found.",
            )

        if not user.is_active:
            AuthService.revoke_all_user_tokens(db, user, reason="DEACTIVATED")
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This user account has been deactivated.",
            )

        # Conditional update guards against concurrent replay races
        claimed = (
            db.query(RefreshToken)
            .filter(RefreshToken.id == row.id, RefreshToken.revoked_at.is_(None))
            .update(
                {
                    RefreshToken.revoked_at: now,
                    RefreshToken.last_used_at: now,
                    RefreshToken.revoked_reason: "ROTATED",
                },
                synchronize_session=False,
            )
        )
        if claimed == 0:
            db.rollback()
            AuthService.revoke_family(db, row.family_id, reason="REUSE_DETECTED")
            user_ref = db.query(User).filter(User.id == row.user_id).first()
            if user_ref is not None:
                user_ref.token_version = int(user_ref.token_version or 0) + 1
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been revoked. Please log in again.",
            )

        new_raw_refresh, new_row = AuthService.issue_refresh_token(
            db,
            user,
            ip_address=ip_address,
            user_agent=user_agent,
            family_id=row.family_id,
        )
        db.query(RefreshToken).filter(RefreshToken.id == row.id).update(
            {RefreshToken.replaced_by_id: new_row.id},
            synchronize_session=False,
        )

        new_access = create_access_token(
            subject=user.id,
            role=user.role,
            token_version=user.token_version,
        )
        db.commit()
        db.refresh(user)
        return user, new_access, new_raw_refresh

    @staticmethod
    def authenticate_user(
        db: Session,
        login_data: LoginRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> Tuple[User, str, str]:
        """Authenticate user credentials, enforce lockout, issue access + rotating refresh token."""
        identifier = login_data.username_or_email.strip()
        clean_password = login_data.password.strip()
        now = datetime.now(timezone.utc)

        # Case-insensitive lookup for username or email
        user = db.query(User).filter(
            or_(
                func.lower(User.username) == identifier.lower(),
                func.lower(User.email) == identifier.lower()
            )
        ).first()

        if not user:
            AuditService.log(
                db,
                action=AuditAction.FAILED_LOGIN,
                description=f"Failed login attempt for non-existent identifier: {identifier}",
                ip_address=ip_address,
                user_agent=user_agent
            )
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username/email or password"
            )

        # Check account lockout with timezone-safe comparison
        locked_until = ensure_utc(user.locked_until)
        if locked_until and locked_until > now:
            minutes_left = int((locked_until - now).total_seconds() / 60) + 1
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Account is temporarily locked due to multiple failed login attempts. Try again in {minutes_left} minutes."
            )

        # Check if active
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account has been deactivated. Please contact an administrator."
            )

        # Verify password (try both stripped and raw password)
        if not (verify_password(clean_password, user.password_hash) or verify_password(login_data.password, user.password_hash)):
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            
            # Check if threshold reached for lockout
            if user.failed_login_attempts >= settings.MAX_FAILED_LOGIN_ATTEMPTS:
                user.locked_until = now + timedelta(minutes=settings.ACCOUNT_LOCKOUT_MINUTES)
                AuditService.log(
                    db,
                    action=AuditAction.ACCOUNT_LOCKED,
                    description=f"Account {user.username} locked for {settings.ACCOUNT_LOCKOUT_MINUTES} minutes after {user.failed_login_attempts} failed attempts",
                    user_id=user.id,
                    entity_type="User",
                    entity_id=str(user.id),
                    ip_address=ip_address,
                    user_agent=user_agent
                )
            else:
                AuditService.log(
                    db,
                    action=AuditAction.FAILED_LOGIN,
                    description=f"Failed password attempt for user {user.username} (Attempt {user.failed_login_attempts})",
                    user_id=user.id,
                    entity_type="User",
                    entity_id=str(user.id),
                    ip_address=ip_address,
                    user_agent=user_agent
                )
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username/email or password"
            )

        # Successful login
        user.failed_login_attempts = 0
        user.locked_until = None
        user.last_login_at = now
        
        token = create_access_token(
            subject=user.id,
            role=user.role,
            token_version=user.token_version,
        )
        raw_refresh, _ = AuthService.issue_refresh_token(
            db,
            user,
            ip_address=ip_address,
            user_agent=user_agent,
        )

        AuditService.log(
            db,
            action=AuditAction.LOGIN,
            description=f"User {user.username} logged in successfully",
            user_id=user.id,
            entity_type="User",
            entity_id=str(user.id),
            ip_address=ip_address,
            user_agent=user_agent
        )
        db.commit()
        db.refresh(user)
        return user, token, raw_refresh

    @staticmethod
    def create_user(
        db: Session,
        user_in: UserCreate,
        creator: Optional[User] = None,
        ip_address: Optional[str] = None
    ) -> User:
        """Create new system user/manager with uniqueness validation."""
        # Check duplicate username
        if db.query(User).filter(func.lower(User.username) == user_in.username.strip().lower()).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this username already exists."
            )

        # Check duplicate email
        if db.query(User).filter(func.lower(User.email) == user_in.email.strip().lower()).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email address already exists."
            )

        verification_token = generate_secure_token()
        now = datetime.now(timezone.utc)

        new_user = User(
            username=user_in.username.strip(),
            full_name=user_in.full_name.strip(),
            email=user_in.email.strip().lower(),
            password_hash=get_password_hash(user_in.password),
            role=user_in.role,
            is_active=user_in.is_active,
            is_email_verified=False,
            email_verification_token=verification_token,
            created_at=now,
            updated_at=now
        )
        db.add(new_user)
        db.flush()

        AuditService.log(
            db,
            action=AuditAction.USER_CREATED,
            description=f"Created user {new_user.username} with role {new_user.role}",
            user_id=creator.id if creator else None,
            entity_type="User",
            entity_id=str(new_user.id),
            new_value={"username": new_user.username, "email": new_user.email, "role": new_user.role},
            ip_address=ip_address
        )

        # Trigger email verification token
        try:
            EmailService.send_verification_email(new_user.email, new_user.username, verification_token)
        except Exception:
            pass

        db.commit()
        db.refresh(new_user)
        return new_user

    @staticmethod
    def verify_email(db: Session, token: str) -> bool:
        """Validate single-use email verification token."""
        user = db.query(User).filter(User.email_verification_token == token).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification token."
            )

        user.is_email_verified = True
        user.email_verification_token = None
        db.commit()
        return True

    @staticmethod
    def initiate_forgot_password(db: Session, email: str) -> bool:
        """Send password reset token without leaking email existence."""
        user = db.query(User).filter(func.lower(User.email) == email.strip().lower()).first()
        if user and user.is_active:
            token = generate_secure_token()
            user.password_reset_token = token
            user.password_reset_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
            db.commit()
            try:
                EmailService.send_password_reset_email(user.email, user.username, token)
            except Exception:
                pass
        return True

    @staticmethod
    def reset_password(db: Session, reset_data: ResetPasswordRequest, ip_address: Optional[str] = None) -> bool:
        """Reset password using secure single-use token."""
        now = datetime.now(timezone.utc)
        user = db.query(User).filter(User.password_reset_token == reset_data.token).first()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired password reset link. Please request a new one."
            )

        expires_at = ensure_utc(user.password_reset_expires_at)
        if not expires_at or expires_at <= now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset token has expired. Please request a new one."
            )

        user.password_hash = get_password_hash(reset_data.new_password)
        user.password_reset_token = None
        user.password_reset_expires_at = None
        user.failed_login_attempts = 0
        user.locked_until = None
        AuthService.revoke_all_user_tokens(db, user, reason="PASSWORD_RESET")

        AuditService.log(
            db,
            action=AuditAction.PASSWORD_RESET,
            description=f"Password was successfully reset for user {user.username}",
            user_id=user.id,
            entity_type="User",
            entity_id=str(user.id),
            ip_address=ip_address
        )
        db.commit()
        return True

    @staticmethod
    def change_password(db: Session, user: User, change_data: ChangePasswordRequest, ip_address: Optional[str] = None) -> bool:
        """Change current user's password."""
        if not verify_password(change_data.current_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect."
            )

        user.password_hash = get_password_hash(change_data.new_password)
        AuthService.revoke_all_user_tokens(db, user, reason="PASSWORD_CHANGED")
        AuditService.log(
            db,
            action=AuditAction.PASSWORD_CHANGED,
            description=f"User {user.username} changed their password",
            user_id=user.id,
            entity_type="User",
            entity_id=str(user.id),
            ip_address=ip_address
        )
        db.commit()
        return True
