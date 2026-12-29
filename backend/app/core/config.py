from typing import List, Optional, Set, Union
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
import json
import os

DEFAULT_DEV_SECRET_KEY = "dev_secret_key_change_in_production_min_32_characters_long_attendance_system"
_WEAK_SECRET_VALUES = {
    "",
    DEFAULT_DEV_SECRET_KEY,
    "changeme",
    "secret",
    "change_me",
    "your-secret-key",
    "your_secret_key",
}


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    PROJECT_NAME: str = "ShiftHorizon"
    VERSION: str = "1.0.3"
    API_V1_STR: str = "/api/v1"

    # Database
    DATABASE_URL: str = "sqlite:///./data/attendance.db"

    # Security
    SECRET_KEY: str = DEFAULT_DEV_SECRET_KEY
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # Short-lived in-memory access token
    REFRESH_TOKEN_EXPIRE_DAYS: int = 90  # Sliding inactivity expiration for rotating refresh token
    REFRESH_COOKIE_NAME: str = "shifthorizon_refresh_token"
    REFRESH_COOKIE_PATH: str = "/api/v1/auth"
    # None -> auto (always True in production or HTTPS requests; False only on plain HTTP dev/test)
    REFRESH_COOKIE_SECURE: Optional[bool] = None

    # Optional environment-gated user seeding (never overwrites existing passwords)
    SEED_DEFAULT_USERS: bool = False
    SEED_ADMIN_USERNAME: str = ""
    SEED_ADMIN_EMAIL: str = ""
    SEED_ADMIN_FULL_NAME: str = "Administrator"
    SEED_ADMIN_PASSWORD: str = ""
    SEED_MANAGER_USERNAME: str = ""
    SEED_MANAGER_EMAIL: str = ""
    SEED_MANAGER_FULL_NAME: str = "Operations Manager"
    SEED_MANAGER_PASSWORD: str = ""
    SEED_EMPLOYEE_USERNAME: str = ""
    SEED_EMPLOYEE_EMAIL: str = ""
    SEED_EMPLOYEE_FULL_NAME: str = "Employee"
    SEED_EMPLOYEE_PASSWORD: str = ""

    @model_validator(mode="after")
    def validate_production_secret_key(self) -> "Settings":
        if self.ENVIRONMENT.strip().lower() == "production":
            key = (self.SECRET_KEY or "").strip()
            if (
                key.lower() in _WEAK_SECRET_VALUES
                or key == DEFAULT_DEV_SECRET_KEY
                or len(key) < 32
                or len(set(key)) < 8
            ):
                raise ValueError(
                    "Invalid SECRET_KEY for production: set a strong, unique SECRET_KEY "
                    "(at least 32 characters with sufficient entropy) in the environment."
                )
        return self

    # CORS Configuration
    FRONTEND_URL: str = "https://attendance-management-system-psi-nine.vercel.app"
    BACKEND_URL: str = "http://localhost:8000"
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://localhost",
        "capacitor://localhost",
        "https://attendance-management-system-psi-nine.vercel.app",
    ]
    # Opt-in only: leave empty in production so arbitrary *.vercel.app sites cannot make credentialed requests
    CORS_ORIGIN_REGEX: str = ""

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        default_origins = [
            "http://localhost:5173",
            "http://localhost:3000",
            "http://localhost:8000",
            "http://localhost",
            "capacitor://localhost",
            "https://attendance-management-system-psi-nine.vercel.app",
        ]
        raw_items: List[str] = []

        if isinstance(v, str):
            cleaned = v.strip()
            # Handle env vars accidentally wrapped in outer quotes (e.g. '["https://..."]')
            if len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in ("'", '"'):
                cleaned = cleaned[1:-1].strip()
            if cleaned.startswith("[") and cleaned.endswith("]"):
                try:
                    parsed = json.loads(cleaned)
                    if isinstance(parsed, list):
                        raw_items = [str(item) for item in parsed]
                except Exception:
                    raw_items = [i for i in cleaned.strip("[]").split(",")]
            else:
                raw_items = [i for i in cleaned.split(",")]
        elif isinstance(v, (list, tuple, set)):
            raw_items = [str(item) for item in v]
        else:
            return default_origins

        normalized: List[str] = []
        for item in raw_items:
            origin = item.strip().strip("'\"").strip().rstrip("/")
            # Never allow wildcard origins (insecure with credentials and unsupported in host globs by Starlette)
            if not origin or "*" in origin:
                continue
            if not origin.startswith(("http://", "https://", "capacitor://")):
                continue
            if origin not in normalized:
                normalized.append(origin)

        # Ensure the trusted production frontend & local dev origins work if env only had broken/wildcard entries
        if not normalized:
            return default_origins
        return normalized

    # Timezone
    APP_TIMEZONE: str = "Asia/Kolkata"

    # Rate Limiting
    AUTH_RATE_LIMIT_MAX_REQUESTS: int = 10
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 60
    REFRESH_RATE_LIMIT_MAX_REQUESTS: int = 30

    # Account Lockout
    MAX_FAILED_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCKOUT_MINUTES: int = 15

    # SMTP Configuration (Gmail SMTP)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = "attendancesystem55@gmail.com"
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "attendancesystem55@gmail.com"
    SMTP_FROM_NAME: str = "ShiftHorizon"
    SMTP_USE_TLS: bool = True

    # Backup Directory
    BACKUP_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "backups")

    @property
    def allowed_cookie_origins(self) -> Set[str]:
        """Exact normalized origins permitted to use cookie-authenticated auth endpoints."""
        origins = {o.strip().rstrip("/").lower() for o in self.CORS_ORIGINS if o and "*" not in o}
        if self.FRONTEND_URL:
            fe = self.FRONTEND_URL.strip().rstrip("/").lower()
            if fe and "*" not in fe:
                origins.add(fe)
        return origins

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
