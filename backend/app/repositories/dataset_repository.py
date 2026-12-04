"""Repository for Dataset catalog queries."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.dataset import Dataset


class DatasetRepository:
    """Data access methods for the datasets table."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def count_all(self) -> int:
        """Count total datasets."""
        stmt = select(func.count()).select_from(Dataset)
        return int(self.db.scalar(stmt) or 0)

    def has_demo_datasets(self) -> bool:
        """Check whether any seeded demo datasets exist."""
        stmt = select(func.count()).select_from(Dataset).where(Dataset.is_demo.is_(True))
        return int(self.db.scalar(stmt) or 0) > 0

    def list_recent(
        self,
        *,
        limit: int = 10,
        search: str | None = None,
        status: str | None = None,
    ) -> tuple[list[Dataset], int]:
        """Return filtered datasets ordered by most recently updated, plus total count."""
        filters = []
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(
                Dataset.name.ilike(pattern) | Dataset.source.ilike(pattern)
            )
        if status and status.lower() != "all":
            filters.append(Dataset.status == status.strip().lower())

        count_stmt = select(func.count()).select_from(Dataset)
        list_stmt = select(Dataset).order_by(Dataset.updated_at.desc()).limit(limit)

        if filters:
            count_stmt = count_stmt.where(*filters)
            list_stmt = list_stmt.where(*filters)

        total = int(self.db.scalar(count_stmt) or 0)
        items = list(self.db.scalars(list_stmt).all())
        return items, total
