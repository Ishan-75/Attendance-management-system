from typing import Optional
import logging

from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.session import engine, SessionLocal

# Import all SQLAlchemy models to register them on Base.metadata
import app.models  # noqa: F401
from app.models.setting import Setting

logger = logging.getLogger("attendance.init_db")


def init_db(db: Optional[Session] = None) -> None:
    """
    Ensure all database tables exist and initialize configurable
    system settings without creating default user accounts
    or destroying existing data.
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
        # 2. Seed configurable system settings if missing
        default_settings = [
            ("company_name", "ShiftHorizon", "Company or organization display name"),
            ("shift_start_time", "09:00", "Standard work shift start time (HH:MM)"),
            ("shift_end_time", "18:00", "Standard work shift end time (HH:MM)"),
            ("break_duration_minutes", "60", "Total lunch and break duration in minutes"),
            ("default_working_hours", "8.0", "Expected full-day working hours"),
            ("half_day_hours", "4.0", "Minimum hours required for half-day"),
            ("overtime_threshold_hours", "8.0", "Hours beyond which overtime compensation applies"),
            ("weekly_off_days", "Saturday,Sunday", "Standard weekly off days"),
            ("grace_period_minutes", "15", "Grace period in minutes before marked late"),
            ("admin_notification_email", "attendancesystem55@gmail.com", "Primary admin email for alerts")
        ]

        for key, value, desc in default_settings:
            setting = db.query(Setting).filter(Setting.key == key).first()

            if not setting:
                db.add(
                    Setting(
                        key=key,
                        value=value,
                        description=desc
                    )
                )

        # Departments and Holidays remain user-customizable and start empty.
        db.commit()

        logger.info("Database startup initialization completed successfully.")

    except Exception as e:
        db.rollback()
        logger.error(
            f"Error during database initialization: {e}",
            exc_info=True
        )
        raise

    finally:
        if should_close:
            db.close()


if __name__ == "__main__":
    init_db()