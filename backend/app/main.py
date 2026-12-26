import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.middleware import SecurityHeadersMiddleware, setup_exception_handlers
from app.api.v1.router import api_router
from app.db.session import SessionLocal
from app.db.init_db import init_db

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("attendance.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Verifying and initializing database on startup...")
    db = SessionLocal()
    try:
        init_db(db)
        logger.info("Database tables and baseline seeds verified successfully.")
    except Exception as e:
        logger.error(f"Critical error during startup database initialization: {e}", exc_info=True)
        raise e
    finally:
        db.close()
    yield
    # Shutdown
    logger.info("Application shutting down...")


is_production = settings.ENVIRONMENT.lower() == "production"

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="ShiftHorizon — Employee Attendance & Workforce Management System API",
    openapi_url=None if is_production else f"{settings.API_V1_STR}/openapi.json",
    docs_url=None if is_production else f"{settings.API_V1_STR}/docs",
    redoc_url=None if is_production else f"{settings.API_V1_STR}/redoc",
    lifespan=lifespan
)

# 1. Security Headers Middleware (inner)
app.add_middleware(SecurityHeadersMiddleware)

# 2. CORS Middleware (outermost, intercepts all OPTIONS and preflight requests)
cors_kwargs = dict(
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"],
    expose_headers=["Content-Disposition"],
)
if settings.CORS_ORIGIN_REGEX:
    cors_kwargs["allow_origin_regex"] = settings.CORS_ORIGIN_REGEX

logger.info("Configured CORS allow_origins=%s (regex=%s)", settings.CORS_ORIGINS, bool(settings.CORS_ORIGIN_REGEX))
app.add_middleware(CORSMiddleware, **cors_kwargs)

# 3. Setup sanitized exception handlers
setup_exception_handlers(app)

# 4. Mount API v1 router
app.include_router(api_router, prefix=settings.API_V1_STR)


# Root health shortcut
@app.get("/health", tags=["Health"])
def root_health():
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION
    }
