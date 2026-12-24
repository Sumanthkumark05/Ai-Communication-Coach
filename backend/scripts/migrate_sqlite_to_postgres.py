"""
Idempotently copies existing local SQLite data (jam_analyzer.db) into a
target Neon PostgreSQL database using Base.metadata topological table order.

Usage (from backend/):
  PYTHONPATH=. ./venv/bin/python scripts/migrate_sqlite_to_postgres.py
  PYTHONPATH=. ./venv/bin/python scripts/migrate_sqlite_to_postgres.py --target "postgresql://..."
"""

import argparse
import json
import os
import sys
from sqlalchemy import create_engine, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.types import JSON as SAJSON

from app.config import settings
from app.database import Base, normalize_database_url
import app.models  # noqa: F401 — register all ORM models on Base.metadata


def migrate_sqlite_to_postgres(sqlite_url: str, target_url: str) -> dict:
    pg_url = normalize_database_url(target_url)
    if not pg_url.startswith("postgresql"):
        raise ValueError("Target database URL must be a PostgreSQL connection string (postgresql://...).")

    src_engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    dst_engine = create_engine(
        pg_url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 15},
    )

    Base.metadata.create_all(bind=dst_engine)

    copied_counts = {}
    with src_engine.connect() as src_conn, dst_engine.begin() as dst_conn:
        for table in Base.metadata.sorted_tables:
            rows = src_conn.execute(select(table)).mappings().all()
            if not rows:
                copied_counts[table.name] = 0
                continue

            json_cols = {c.name for c in table.columns if isinstance(c.type, SAJSON)}
            payload = []
            for row in rows:
                item = dict(row)
                for col in json_cols:
                    val = item.get(col)
                    if isinstance(val, str):
                        try:
                            item[col] = json.loads(val)
                        except Exception:
                            pass
                payload.append(item)

            stmt = pg_insert(table).values(payload).on_conflict_do_nothing()
            res = dst_conn.execute(stmt)
            copied_counts[table.name] = res.rowcount if res.rowcount is not None and res.rowcount >= 0 else len(payload)

    return copied_counts


def main():
    parser = argparse.ArgumentParser(description="Migrate local SQLite TwinAI data to Neon PostgreSQL.")
    parser.add_argument("--sqlite", default="sqlite:///./jam_analyzer.db", help="Source SQLite URL")
    parser.add_argument("--target", default=settings.DATABASE_URL, help="Target Neon PostgreSQL URL")
    args = parser.parse_args()

    if args.sqlite == "sqlite:///./jam_analyzer.db" and not os.path.exists("jam_analyzer.db"):
        print("Source SQLite file backend/jam_analyzer.db not found; creating empty tables only.")

    counts = migrate_sqlite_to_postgres(args.sqlite, args.target)
    print("Migration completed. Copied rows per table:")
    for tbl, cnt in counts.items():
        if cnt:
            print(f"  {tbl}: {cnt}")


if __name__ == "__main__":
    main()
