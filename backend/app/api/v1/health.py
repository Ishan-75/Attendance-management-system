import logging
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.db.session import get_db
from app.core.config import settings

logger = logging.getLogger("attendance.health")
router = APIRouter(tags=["Health"])


@router.get("/health")
def liveness_check():
    """Liveness probe: verifies that the application process is running."""
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT
    }


@router.get("/health/ready")
def readiness_check(db: Session = Depends(get_db)):
    """Readiness probe: verifies database connectivity and operational readiness."""
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "ready",
            "database": "connected",
            "environment": settings.ENVIRONMENT,
            "version": settings.VERSION
        }
    except Exception as e:
        logger.error(f"Readiness check failed: {e}", exc_info=True)
        detail = "Database is unavailable." if settings.ENVIRONMENT.lower() == "production" else f"Database is unavailable: {str(e)}"
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detail
        )
