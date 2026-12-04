import pytest
from sqlalchemy import text

from app.db.session import engine


@pytest.mark.integration
def test_mysql_connection() -> None:
    """Requires a reachable MySQL instance configured via .env / DATABASE_URL."""
    with engine.connect() as connection:
        assert connection.execute(text("SELECT 1")).scalar_one() == 1
        assert connection.execute(text("SELECT DATABASE()")).scalar_one() is not None