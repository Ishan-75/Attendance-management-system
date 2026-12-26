from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
import json
import os


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    PROJECT_NAME: str = "ShiftHorizon"
    VERSION: str = "1.0.2"
    API_V1_STR: str = "/api/v1"

    # Database
    DATABASE_URL: str = "sqlite:///./data/attendance.db"

    # Security
    SECRET_KEY: str = "dev_secret_key_change_in_production_min_32_characters_long_attendance_system"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours for manager/admin session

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

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
