"""Standalone database connectivity check.

Usage:
    python -m app.db.test_connection
"""

from sqlalchemy import text

from app.db.session import engine


def check_database_connection() -> None:
    with engine.connect() as connection:
        value = connection.execute(text("SELECT 1")).scalar_one()
    if value != 1:
        raise RuntimeError(f"Unexpected database response: {value}")


if __name__ == "__main__":
    check_database_connection()
    print("Database connection OK")