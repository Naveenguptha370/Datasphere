"""Repositories for DataSource and Dataset CRUD operations."""

from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.data_source import DataSource
from app.models.dataset import Dataset


class DataSourceRepository:
    """Persistence operations for the data_sources table."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_sources(
        self,
        *,
        connector_type: str | None = None,
        search: str | None = None,
        limit: int = 50,
    ) -> tuple[list[DataSource], int]:
        """List configured data sources with optional filters."""
        filters = []
        if connector_type and connector_type.lower() != "all":
            filters.append(DataSource.connector_type == connector_type.strip().lower())
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(DataSource.name.ilike(pattern))

        count_stmt = select(func.count()).select_from(DataSource)
        list_stmt = select(DataSource).order_by(DataSource.updated_at.desc()).limit(limit)
        if filters:
            count_stmt = count_stmt.where(*filters)
            list_stmt = list_stmt.where(*filters)

        total = int(self.db.scalar(count_stmt) or 0)
        items = list(self.db.scalars(list_stmt).all())
        return items, total

    def get_by_id(self, source_id: UUID) -> DataSource | None:
        """Fetch a DataSource by UUID."""
        return self.db.scalar(select(DataSource).where(DataSource.id == source_id))

    def create(self, source: DataSource) -> DataSource:
        """Persist a new DataSource entity."""
        self.db.add(source)
        self.db.commit()
        self.db.refresh(source)
        return source

    def save(self, source: DataSource) -> DataSource:
        """Commit mutations on a DataSource entity."""
        self.db.add(source)
        self.db.commit()
        self.db.refresh(source)
        return source

    def delete(self, source: DataSource) -> None:
        """Delete a DataSource row."""
        self.db.delete(source)
        self.db.commit()


class DatasetIngestionRepository:
    """CRUD data access methods for datasets."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_datasets(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Dataset], int]:
        """Paginated dataset listing with search and status filtering."""
        filters = []
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(Dataset.name.ilike(pattern) | Dataset.source.ilike(pattern))
        if status and status.lower() != "all":
            filters.append(Dataset.status == status.strip().lower())

        count_stmt = select(func.count()).select_from(Dataset)
        list_stmt = (
            select(Dataset)
            .order_by(Dataset.updated_at.desc())
            .offset(offset)
            .limit(limit)
        )
        if filters:
            count_stmt = count_stmt.where(*filters)
            list_stmt = list_stmt.where(*filters)

        total = int(self.db.scalar(count_stmt) or 0)
        items = list(self.db.scalars(list_stmt).all())
        return items, total

    def get_by_id(self, dataset_id: UUID) -> Dataset | None:
        """Fetch a dataset by UUID."""
        return self.db.scalar(select(Dataset).where(Dataset.id == dataset_id))

    def create(self, dataset: Dataset) -> Dataset:
        """Persist a new Dataset entity."""
        self.db.add(dataset)
        self.db.commit()
        self.db.refresh(dataset)
        return dataset

    def save(self, dataset: Dataset) -> Dataset:
        """Commit updates to an existing Dataset entity."""
        self.db.add(dataset)
        self.db.commit()
        self.db.refresh(dataset)
        return dataset

    def delete(self, dataset: Dataset) -> None:
        """Delete a Dataset row."""
        self.db.delete(dataset)
        self.db.commit()
