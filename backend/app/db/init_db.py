from datetime import datetime, timezone
from typing import Optional
import logging

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.attendance_calc import DEFAULT_SETTINGS, LEGACY_SETTING_ALIASES
from app.core.config import settings
from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import engine, SessionLocal

# Import all SQLAlchemy models to register them on Base.metadata
import app.models  # noqa: F401
from app.models.setting import Setting
from app.models.user import User, UserRole

logger = logging.getLogger("attendance.init_db")


def _seed_user_if_missing(
    db: Session,
    *,
    username: str,
    email: str,
    full_name: str,
    password: str,
    role: str,
) -> bool:
    """
    Create a single seed user ONLY if no account with the same username or email exists.
    Never modifies or resets existing user accounts, and never logs passwords.
    """
    clean_username = username.strip()
    clean_email = email.strip().lower()
    if not clean_username or not clean_email or not password:
        logger.warning(
            "Skipping env-gated seed for role %s because username, email, or password env var is empty.",
            role,
        )
        return False

    existing = db.query(User).filter(
        or_(
            func.lower(User.username) == clean_username.lower(),
            func.lower(User.email) == clean_email,
        )
    ).first()

    if existing:
        logger.info("Seed user '%s' (role=%s) already exists; leaving unchanged.", existing.username, existing.role)
        return False

    now = datetime.now(timezone.utc)
    db.add(
        User(
            username=clean_username,
            full_name=(full_name or clean_username).strip(),
            email=clean_email,
            password_hash=get_password_hash(password),
            role=role,
            is_active=True,
            is_email_verified=True,
            created_at=now,
            updated_at=now,
        )
    )
    logger.info("Created initial seed user '%s' with role=%s.", clean_username, role)
    return True


def init_db(db: Optional[Session] = None) -> None:
    """
    Ensure database tables exist, preserve previously saved shift settings
    (copying legacy alias keys into canonical keys if needed), and optionally
    seed initial users ONLY when SEED_DEFAULT_USERS=true with credentials
    provided via environment variables. Never resets or logs passwords.
    """
    logger.info("Verifying database schema and registering SQLAlchemy models...")

    # 1. Create database tables if they do not exist
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables verified.")

    should_close = False
    if db is None:
        db = SessionLocal()
        should_close = True

    try:
        # 2. Seed configurable system settings if missing, preserving legacy saved values
        for key, default_value, desc in DEFAULT_SETTINGS:
            existing = db.query(Setting).filter(Setting.key == key).first()
            if existing:
                continue

            value_to_use = default_value
            for alias in LEGACY_SETTING_ALIASES.get(key, ()):
                alias_row = db.query(Setting).filter(Setting.key == alias).first()
                if alias_row is not None and alias_row.value is not None and str(alias_row.value).strip() != "":
                    value_to_use = str(alias_row.value)
                    logger.info("Preserved legacy setting '%s' value under canonical key '%s'.", alias, key)
                    break

            db.add(Setting(key=key, value=value_to_use, description=desc))

        # 3. Optional env-gated user seeding (off by default)
        if settings.SEED_DEFAULT_USERS:
            seed_specs = [
                (
                    settings.SEED_ADMIN_USERNAME,
                    settings.SEED_ADMIN_EMAIL,
                    settings.SEED_ADMIN_FULL_NAME,
                    settings.SEED_ADMIN_PASSWORD,
                    UserRole.ADMIN,
                ),
                (
                    settings.SEED_MANAGER_USERNAME,
                    settings.SEED_MANAGER_EMAIL,
                    settings.SEED_MANAGER_FULL_NAME,
                    settings.SEED_MANAGER_PASSWORD,
                    UserRole.MANAGER,
                ),
                (
                    settings.SEED_EMPLOYEE_USERNAME,
                    settings.SEED_EMPLOYEE_EMAIL,
                    settings.SEED_EMPLOYEE_FULL_NAME,
                    settings.SEED_EMPLOYEE_PASSWORD,
                    UserRole.EMPLOYEE,
                ),
            ]
            for uname, uemail, ufull, upw, urole in seed_specs:
                if uname or uemail or upw:
                    _seed_user_if_missing(
                        db,
                        username=uname,
                        email=uemail,
                        full_name=ufull,
                        password=upw,
                        role=urole,
                    )
        else:
            logger.info("User seeding disabled (SEED_DEFAULT_USERS=false).")

        db.commit()
        logger.info("Database startup initialization completed successfully.")

    except Exception as e:
        db.rollback()
        logger.error("Error during database initialization: %s", e, exc_info=True)
        raise

    finally:
        if should_close:
            db.close()


if __name__ == "__main__":
    init_db()
