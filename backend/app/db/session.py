import os
import ssl
from typing import Generator, Tuple, Dict, Any
from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings


def get_resolved_database_config() -> Tuple[str, Dict[str, Any]]:
    """
    Resolve DATABASE_URL and connect_args cleanly.
    - SQLite: resolves relative paths stably against backend/.
    - PostgreSQL (Supabase / Render / Neon): normalizes postgres:// and postgresql://
      to postgresql+psycopg:// and enforces sslmode=require for non-local hosts unless set.
    - MySQL (Aiven / Oracle Cloud / RDS): kept for migration & rollback compatibility.
    """
    raw_url = settings.DATABASE_URL.strip() if settings.DATABASE_URL else "sqlite:///./data/attendance.db"

    if raw_url.startswith("sqlite:///./") or raw_url.startswith("sqlite:///.\\"):
        rel_path = raw_url.split("sqlite:///", 1)[1]
        backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        abs_db_path = os.path.abspath(os.path.join(backend_dir, rel_path))
        os.makedirs(os.path.dirname(abs_db_path), exist_ok=True)
        norm_path = abs_db_path.replace("\\", "/")
        return f"sqlite:///{norm_path}", {"check_same_thread": False}

    elif raw_url.startswith("sqlite:///"):
        db_path = raw_url.replace("sqlite:///", "")
        db_dir = os.path.dirname(db_path)
        if db_dir:
            os.makedirs(db_dir, exist_ok=True)
        return raw_url, {"check_same_thread": False}

    elif raw_url.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
        norm_url = raw_url
        if norm_url.startswith("postgres://"):
            norm_url = norm_url.replace("postgres://", "postgresql+psycopg://", 1)
        elif norm_url.startswith("postgresql://"):
            norm_url = norm_url.replace("postgresql://", "postgresql+psycopg://", 1)

        parsed = urlparse(norm_url)
        params = parse_qs(parsed.query)
        is_local = parsed.hostname in {"localhost", "127.0.0.1", "::1", None}
        if not is_local and "sslmode" not in {k.lower() for k in params}:
            params["sslmode"] = ["require"]

        flat_params = {k: v[0] if len(v) == 1 else v for k, v in params.items()}
        new_query = urlencode(flat_params, doseq=True)
        norm_url = urlunparse((
            parsed.scheme,
            parsed.netloc,
            parsed.path,
            parsed.params,
            new_query,
            parsed.fragment
        ))
        return norm_url, {}

    elif raw_url.startswith(("mysql://", "mysql+pymysql://")):
        norm_url = raw_url
        if norm_url.startswith("mysql://"):
            norm_url = norm_url.replace("mysql://", "mysql+pymysql://", 1)

        connect_args: Dict[str, Any] = {}
        parsed = urlparse(norm_url)
        if parsed.query:
            params = parse_qs(parsed.query)
            needs_ssl = False
            clean_params = {}
            for k, v in params.items():
                k_lower = k.lower().replace("-", "_")
                if k_lower in ["ssl_mode", "ssl", "sslmode"]:
                    if any(val.upper() in ["REQUIRED", "TRUE", "1", "VERIFY_CA", "VERIFY_IDENTITY"] for val in v):
                        needs_ssl = True
                else:
                    clean_params[k] = v[0] if len(v) == 1 else v

            if needs_ssl:
                ssl_ctx = ssl.create_default_context()
                ssl_ctx.check_hostname = False
                ssl_ctx.verify_mode = ssl.CERT_NONE
                connect_args["ssl"] = ssl_ctx

            new_query = urlencode(clean_params)
            norm_url = urlunparse((
                parsed.scheme,
                parsed.netloc,
                parsed.path,
                parsed.params,
                new_query,
                parsed.fragment
            ))

        return norm_url, connect_args

    return raw_url, {}


RESOLVED_DATABASE_URL, DB_CONNECT_ARGS = get_resolved_database_config()
is_sqlite = RESOLVED_DATABASE_URL.startswith("sqlite")
is_mysql = RESOLVED_DATABASE_URL.startswith("mysql")
is_postgres = RESOLVED_DATABASE_URL.startswith("postgresql")

if is_sqlite:
    engine = create_engine(
        RESOLVED_DATABASE_URL,
        connect_args=DB_CONNECT_ARGS,
        echo=False
    )

    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()

elif is_postgres:
    # Supabase PostgreSQL (compatible with direct connections and session/transaction poolers)
    # Note: prepare_threshold=None disables psycopg3 prepared statements when using PgBouncer transaction pooler (port 6543)
    pg_connect_args = dict(DB_CONNECT_ARGS)
    if ":6543/" in RESOLVED_DATABASE_URL:
        pg_connect_args["prepare_threshold"] = None

    engine = create_engine(
        RESOLVED_DATABASE_URL,
        connect_args=pg_connect_args,
        pool_size=5,
        max_overflow=10,
        pool_recycle=1800,
        pool_pre_ping=True,
        pool_timeout=30,
        echo=False
    )

elif is_mysql:
    # Legacy Aiven / MySQL support retained for migration & rollback
    engine = create_engine(
        RESOLVED_DATABASE_URL,
        connect_args=DB_CONNECT_ARGS,
        pool_size=10,
        max_overflow=20,
        pool_recycle=3600,
        pool_pre_ping=True,
        pool_timeout=30,
        echo=False
    )

else:
    engine = create_engine(
        RESOLVED_DATABASE_URL,
        pool_size=10,
        max_overflow=20,
        pool_recycle=3600,
        pool_pre_ping=True,
        echo=False
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Dependency for obtaining database sessions per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
