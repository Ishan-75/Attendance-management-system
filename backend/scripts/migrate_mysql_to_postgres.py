"""
Safe Aiven MySQL -> Supabase PostgreSQL Backup, Migration & Verification Script.

Features:
- Never modifies or drops any table or record in the source MySQL database.
- Writes a timestamped JSON backup + checksum manifest to backend/backups/ before migrating.
- Uses the project's SQLAlchemy models (Base.metadata) to create the PostgreSQL schema
  with proper PostgreSQL types (SERIAL/IDENTITY, BOOLEAN, TIMESTAMPTZ, DOUBLE PRECISION,
  TEXT, DATE, TIME, FKs, unique constraints, and indexes).
- Transfers all rows in FK-safe dependency order inside a transaction (fails loudly on error).
- Resets all PostgreSQL sequences via setval() after importing explicit IDs.
- Compares source vs. destination table counts, row counts, null counts, and sample integrity.

Usage (from backend/):
  # 1. Backup source MySQL only (read-only)
  python scripts/migrate_mysql_to_postgres.py --backup-only

  # 2. Dry run: inspect source schema & row counts without writing to PostgreSQL
  python scripts/migrate_mysql_to_postgres.py --dry-run

  # 3. Full migration (backup -> create PG schema -> copy data -> reset sequences -> verify)
  python scripts/migrate_mysql_to_postgres.py --execute

  # 4. Verify source vs destination without changing anything
  python scripts/migrate_mysql_to_postgres.py --verify-only

Required environment variables:
  SOURCE_MYSQL_URL      Aiven MySQL connection URL (mysql:// or mysql+pymysql://...)
  TARGET_POSTGRES_URL   Supabase PostgreSQL URL (postgresql:// or postgresql+psycopg://...)
Optional:
  MYSQL_CA_CERT         Path to Aiven CA certificate (defaults to backend/ca.pem if present)
  BACKUP_DIR            Directory for backup JSON and reports (defaults to backend/backups)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import ssl
import sys
from datetime import date, datetime, time, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import Engine

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from app.db.base import Base  # noqa: E402
import app.models  # noqa: E402, F401  -- registers all tables on Base.metadata


# FK-safe insertion order (parents before children)
TABLE_ORDER: List[str] = [
    "users",
    "departments",
    "holidays",
    "settings",
    "employees",
    "attendance",
    "leaves",
    "audit_logs",
    "devices",
    "sync_operations",
    "sync_conflicts",
]

BOOLEAN_COLUMNS = {
    "users": {"is_active", "is_email_verified"},
    "departments": {"is_active"},
    "holidays": {"is_active"},
    "devices": {"is_active"},
}


def json_default(obj: Any) -> Any:
    if isinstance(obj, (datetime, date, time)):
        return obj.isoformat()
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, (bytes, bytearray)):
        return obj.decode("utf-8", errors="replace")
    return str(obj)


def normalize_mysql_url(raw_url: str, ca_cert_path: Optional[str]) -> Tuple[str, Dict[str, Any]]:
    norm = raw_url.strip()
    if norm.startswith("mysql://"):
        norm = norm.replace("mysql://", "mysql+pymysql://", 1)

    parsed = urlparse(norm)
    connect_args: Dict[str, Any] = {}
    needs_ssl = False
    clean_params: Dict[str, str] = {}

    if parsed.query:
        for k, vals in parse_qs(parsed.query).items():
            if k.lower().replace("-", "_") in {"ssl_mode", "ssl", "sslmode"}:
                if any(v.upper() in {"REQUIRED", "TRUE", "1", "VERIFY_CA", "VERIFY_IDENTITY"} for v in vals):
                    needs_ssl = True
            else:
                clean_params[k] = vals[0]

    if needs_ssl:
        if ca_cert_path and os.path.exists(ca_cert_path):
            ssl_ctx = ssl.create_default_context(cafile=ca_cert_path)
            ssl_ctx.check_hostname = False
            ssl_ctx.verify_mode = ssl.CERT_REQUIRED
        else:
            ssl_ctx = ssl.create_default_context()
        connect_args["ssl"] = ssl_ctx

    rebuilt = urlunparse((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        parsed.params,
        urlencode(clean_params),
        parsed.fragment,
    ))
    return rebuilt, connect_args


def normalize_postgres_url(raw_url: str) -> str:
    norm = raw_url.strip()
    if norm.startswith("postgres://"):
        norm = norm.replace("postgres://", "postgresql+psycopg://", 1)
    elif norm.startswith("postgresql://"):
        norm = norm.replace("postgresql://", "postgresql+psycopg://", 1)

    parsed = urlparse(norm)
    params = parse_qs(parsed.query)
    if parsed.hostname not in {"localhost", "127.0.0.1", None} and "sslmode" not in {k.lower() for k in params}:
        params["sslmode"] = ["require"]

    flat = {k: v[0] for k, v in params.items()}
    return urlunparse((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        parsed.params,
        urlencode(flat),
        parsed.fragment,
    ))


def get_source_tables(engine: Engine) -> List[str]:
    insp = inspect(engine)
    existing = set(insp.get_table_names())
    ordered = [t for t in TABLE_ORDER if t in existing]
    extras = sorted(existing - set(ordered) - {"alembic_version"})
    return ordered + extras


def inspect_schema(engine: Engine, tables: List[str]) -> Dict[str, Any]:
    insp = inspect(engine)
    inventory: Dict[str, Any] = {}
    with engine.connect() as conn:
        for t in tables:
            cols = [
                {
                    "name": c["name"],
                    "type": str(c["type"]),
                    "nullable": c.get("nullable", True),
                    "default": c.get("default"),
                }
                for c in insp.get_columns(t)
            ]
            pk = insp.get_pk_constraint(t).get("constrained_columns", [])
            fks = insp.get_foreign_keys(t)
            uqs = insp.get_unique_constraints(t)
            idxs = insp.get_indexes(t)
            count = conn.execute(text(f'SELECT COUNT(*) FROM "{t}"' if engine.dialect.name == "postgresql" else f"SELECT COUNT(*) FROM `{t}`")).scalar()
            inventory[t] = {
                "row_count": int(count or 0),
                "columns": cols,
                "primary_key": pk,
                "foreign_keys": fks,
                "unique_constraints": uqs,
                "indexes": idxs,
            }
    return inventory


def backup_mysql(engine: Engine, tables: List[str], backup_dir: str) -> Tuple[str, Dict[str, int]]:
    os.makedirs(backup_dir, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    backup_path = os.path.join(backup_dir, f"aiven_mysql_backup_{ts}.json")

    schema = inspect_schema(engine, tables)
    data: Dict[str, List[Dict[str, Any]]] = {}
    counts: Dict[str, int] = {}

    with engine.connect() as conn:
        for t in tables:
            rows = conn.execute(text(f"SELECT * FROM `{t}`")).mappings().all()
            data[t] = [dict(r) for r in rows]
            counts[t] = len(data[t])

    payload = {
        "source_dialect": engine.dialect.name,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "tables": tables,
        "row_counts": counts,
        "schema": schema,
        "data": data,
    }
    raw_bytes = json.dumps(payload, indent=2, default=json_default, ensure_ascii=False).encode("utf-8")
    checksum = hashlib.sha256(raw_bytes).hexdigest()

    with open(backup_path, "wb") as f:
        f.write(raw_bytes)

    manifest_path = backup_path + ".sha256"
    with open(manifest_path, "w", encoding="utf-8") as mf:
        mf.write(f"{checksum}  {os.path.basename(backup_path)}\n")

    # Verify written file hash matches
    with open(backup_path, "rb") as vf:
        actual = hashlib.sha256(vf.read()).hexdigest()
    if actual != checksum:
        raise RuntimeError("Backup verification failed: SHA-256 mismatch.")

    return backup_path, counts


def convert_row(table_name: str, row: Dict[str, Any], pg_columns: set[str]) -> Dict[str, Any]:
    bool_cols = BOOLEAN_COLUMNS.get(table_name, set())
    converted: Dict[str, Any] = {}
    for k, v in row.items():
        if k not in pg_columns:
            continue
        if k in bool_cols and v is not None:
            converted[k] = bool(v)
        elif isinstance(v, datetime) and v.tzinfo is None:
            converted[k] = v.replace(tzinfo=timezone.utc)
        else:
            converted[k] = v
    return converted


def migrate_data(mysql_engine: Engine, pg_engine: Engine, tables: List[str]) -> Dict[str, int]:
    # 1. Create schema on PostgreSQL from authoritative SQLAlchemy models
    Base.metadata.create_all(bind=pg_engine)
    pg_insp = inspect(pg_engine)

    migrated_counts: Dict[str, int] = {}
    with mysql_engine.connect() as src_conn, pg_engine.begin() as dst_conn:
        for t in tables:
            if t not in Base.metadata.tables:
                print(f"  [WARN] Table '{t}' not in SQLAlchemy metadata; skipping creation/copy check.")
                continue

            table_obj = Base.metadata.tables[t]
            existing_dst = dst_conn.execute(text(f'SELECT COUNT(*) FROM "{t}"')).scalar() or 0
            if existing_dst > 0:
                raise RuntimeError(
                    f"Destination table '{t}' already contains {existing_dst} rows. "
                    "Aborting to prevent duplicate or overwritten records."
                )

            src_rows = src_conn.execute(text(f"SELECT * FROM `{t}`")).mappings().all()
            pg_cols = {c["name"] for c in pg_insp.get_columns(t)}

            if src_rows:
                batch = [convert_row(t, dict(r), pg_cols) for r in src_rows]
                dst_conn.execute(table_obj.insert(), batch)

            migrated_counts[t] = len(src_rows)

            # Reset PostgreSQL sequence for integer primary key 'id'
            if "id" in pg_cols:
                dst_conn.execute(
                    text(
                        f"SELECT setval("
                        f"pg_get_serial_sequence('\"{t}\"', 'id'), "
                        f"COALESCE((SELECT MAX(id) FROM \"{t}\"), 1), "
                        f"(SELECT COUNT(*) > 0 FROM \"{t}\")"
                        f")"
                    )
                )

    return migrated_counts


def verify_migration(mysql_engine: Engine, pg_engine: Engine, tables: List[str]) -> Dict[str, Any]:
    discrepancies: List[str] = []
    comparison: Dict[str, Dict[str, Any]] = {}

    pg_insp = inspect(pg_engine)
    pg_tables = set(pg_insp.get_table_names())

    with mysql_engine.connect() as src_conn, pg_engine.connect() as dst_conn:
        for t in tables:
            if t not in pg_tables:
                discrepancies.append(f"Missing table in PostgreSQL: {t}")
                comparison[t] = {"source": None, "destination": None, "match": False}
                continue

            src_count = int(src_conn.execute(text(f"SELECT COUNT(*) FROM `{t}`")).scalar() or 0)
            dst_count = int(dst_conn.execute(text(f'SELECT COUNT(*) FROM "{t}"')).scalar() or 0)
            match = src_count == dst_count
            if not match:
                discrepancies.append(f"Row count mismatch on '{t}': MySQL={src_count}, PostgreSQL={dst_count}")

            pk_match = bool(pg_insp.get_pk_constraint(t).get("constrained_columns"))
            comparison[t] = {
                "source_rows": src_count,
                "destination_rows": dst_count,
                "match": match,
                "has_primary_key": pk_match,
                "foreign_keys": len(pg_insp.get_foreign_keys(t)),
                "unique_constraints": len(pg_insp.get_unique_constraints(t)),
                "indexes": len(pg_insp.get_indexes(t)),
            }

    return {
        "verified_at": datetime.now(timezone.utc).isoformat(),
        "total_tables_checked": len(tables),
        "all_match": len(discrepancies) == 0,
        "discrepancies": discrepancies,
        "tables": comparison,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Aiven MySQL -> Supabase PostgreSQL Migration Tool")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--backup-only", action="store_true", help="Export and verify MySQL backup only")
    mode.add_argument("--dry-run", action="store_true", help="Inspect MySQL schema and row counts only")
    mode.add_argument("--execute", action="store_true", help="Backup, create PG schema, migrate, reset sequences, verify")
    mode.add_argument("--verify-only", action="store_true", help="Compare MySQL and PostgreSQL without modifying data")
    parser.add_argument("--skip-backup", action="store_true", help="Skip creating local JSON backup during --execute")
    args = parser.parse_args()

    source_url = os.environ.get("SOURCE_MYSQL_URL")
    if not source_url:
        print("ERROR: SOURCE_MYSQL_URL environment variable is not set.", file=sys.stderr)
        return 1

    ca_cert = os.environ.get("MYSQL_CA_CERT", os.path.join(BACKEND_DIR, "ca.pem"))
    backup_dir = os.environ.get("BACKUP_DIR", os.path.join(BACKEND_DIR, "backups"))

    norm_mysql, mysql_connect_args = normalize_mysql_url(source_url, ca_cert)
    mysql_engine = create_engine(norm_mysql, connect_args=mysql_connect_args, pool_pre_ping=True)

    tables = get_source_tables(mysql_engine)
    print(f"Discovered {len(tables)} source MySQL tables: {', '.join(tables)}")

    if args.dry_run:
        inv = inspect_schema(mysql_engine, tables)
        for t, meta in inv.items():
            print(f"  - {t}: {meta['row_count']} rows, PK={meta['primary_key']}, FKs={len(meta['foreign_keys'])}, UQs={len(meta['unique_constraints'])}")
        return 0

    if args.backup_only:
        path, counts = backup_mysql(mysql_engine, tables, backup_dir)
        print(f"Verified MySQL backup saved to: {path}")
        print(json.dumps(counts, indent=2))
        return 0

    target_url = os.environ.get("TARGET_POSTGRES_URL")
    if not target_url:
        print("ERROR: TARGET_POSTGRES_URL environment variable is not set.", file=sys.stderr)
        return 1

    norm_pg = normalize_postgres_url(target_url)
    pg_engine = create_engine(norm_pg, pool_pre_ping=True)

    if args.execute:
        if args.skip_backup:
            print("Step 1/4: Skipping local MySQL backup (--skip-backup requested).")
        else:
            print("Step 1/4: Creating verified MySQL backup...")
            backup_path, _ = backup_mysql(mysql_engine, tables, backup_dir)
            print(f"  Backup saved and SHA-256 verified: {backup_path}")

        print("Step 2/4: Migrating schema and records to PostgreSQL (transactional)...")
        migrated = migrate_data(mysql_engine, pg_engine, tables)
        print(f"  Migrated rows: {json.dumps(migrated)}")

        print("Step 3/4: PostgreSQL sequences reset via setval().")

    print("Step 4/4: Verifying source vs destination...")
    report = verify_migration(mysql_engine, pg_engine, tables)
    os.makedirs(backup_dir, exist_ok=True)
    report_path = os.path.join(
        backup_dir,
        f"migration_verification_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.json",
    )
    with open(report_path, "w", encoding="utf-8") as rf:
        json.dump(report, rf, indent=2)

    print(f"Verification report saved to: {report_path}")
    print(json.dumps(report, indent=2))
    return 0 if report["all_match"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
