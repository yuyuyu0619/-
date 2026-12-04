"""SQLAlchemy models.

Business tables are intentionally not defined in this phase.
Import models here so that Alembic can discover their metadata later.
"""

from app.db.base import Base

__all__ = ["Base"]