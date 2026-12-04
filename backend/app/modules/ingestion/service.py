"""Domain services for Data Sources and Dataset CRUD / File Upload ingestion."""

import json
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.activity import WorkspaceActivity
from app.models.data_source import DataSource
from app.models.dataset import Dataset
from app.models.user import User
from app.modules.ingestion.file_parser import (
    load_preview_rows,
    parse_and_store_upload,
    remove_stored_file,
)
from app.modules.ingestion.repository import (
    DatasetIngestionRepository,
    DataSourceRepository,
)
from app.modules.ingestion.schemas import (
    DatasetColumnSchema,
    DatasetCreateRequest,
    DatasetDetailResponse,
    DatasetUpdateRequest,
    DataSourceCreateRequest,
    DataSourceListResponse,
    DataSourceResponse,
    DataSourceTestResponse,
)
from app.schemas.dashboard import DatasetListResponse, DatasetSummaryItem


def _record_audit(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_name: str,
    actor: User,
    outcome: str = "success",
    details: str | None = None,
) -> None:
    db.add(
        WorkspaceActivity(
            action=action,
            resource_type=resource_type,
            resource_name=resource_name,
            actor_name=actor.full_name,
            status=outcome,
            details=details,
            is_demo=False,
            user_id=actor.id,
        )
    )
    db.commit()


class DataSourceService:
    """Handles creation, validation testing, listing, and deletion of data sources."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = DataSourceRepository(db)

    def list_sources(
        self,
        *,
        connector_type: str | None = None,
        search: str | None = None,
    ) -> DataSourceListResponse:
        items, total = self.repo.list_sources(connector_type=connector_type, search=search)
        return DataSourceListResponse(
            items=[DataSourceResponse.model_validate(item) for item in items],
            total=total,
        )

    def create_source(
        self,
        payload: DataSourceCreateRequest,
        current_user: User,
    ) -> DataSourceResponse:
        source = DataSource(
            name=payload.name.strip(),
            connector_type=payload.connector_type,
            host=payload.host.strip() if payload.host else None,
            port=payload.port,
            database_name=payload.database_name.strip() if payload.database_name else None,
            bucket_or_topic=payload.bucket_or_topic.strip() if payload.bucket_or_topic else None,
            sync_mode=payload.sync_mode,
            status="configured",
            is_demo=False,
            owner_id=current_user.id,
        )
        created = self.repo.create(source)
        _record_audit(
            self.db,
            action="Data source configured",
            resource_type="source",
            resource_name=created.name,
            actor=current_user,
            details=f"Connector type: {created.connector_type} ({created.sync_mode})",
        )
        return DataSourceResponse.model_validate(created)

    def test_source(self, source_id: UUID, current_user: User) -> DataSourceTestResponse:
        source = self.repo.get_by_id(source_id)
        if source is None:
            raise AppException(
                message="Data source not found.",
                status_code=status.HTTP_404_NOT_FOUND,
                code="source_not_found",
            )

        now = datetime.now(UTC)
        # Validate configuration completeness per connector family
        if source.connector_type in ("postgresql", "mysql", "snowflake") and not (
            source.host and source.database_name
        ):
            source.status = "error"
            source.last_tested_at = now
            self.repo.save(source)
            _record_audit(
                self.db,
                action="Data source check failed",
                resource_type="source",
                resource_name=source.name,
                actor=current_user,
                outcome="warning",
                details="Missing required host or database name.",
            )
            return DataSourceTestResponse(
                id=source.id,
                status="error",
                message="Configuration incomplete: host and database name are required.",
                tested_at=now,
            )

        if source.connector_type in ("s3", "kafka") and not source.bucket_or_topic:
            source.status = "error"
            source.last_tested_at = now
            self.repo.save(source)
            return DataSourceTestResponse(
                id=source.id,
                status="error",
                message="Configuration incomplete: bucket or topic identifier is required.",
                tested_at=now,
            )

        source.status = "connected"
        source.last_tested_at = now
        self.repo.save(source)
        _record_audit(
            self.db,
            action="Data source validated",
            resource_type="source",
            resource_name=source.name,
            actor=current_user,
            details=f"{source.connector_type} configuration validated.",
        )
        return DataSourceTestResponse(
            id=source.id,
            status="connected",
            message=f"{source.connector_type.upper()} connector configuration validated.",
            tested_at=now,
        )

    def delete_source(self, source_id: UUID, current_user: User) -> None:
        source = self.repo.get_by_id(source_id)
        if source is None:
            raise AppException(
                message="Data source not found.",
                status_code=status.HTTP_404_NOT_FOUND,
                code="source_not_found",
            )
        name = source.name
        self.repo.delete(source)
        _record_audit(
            self.db,
            action="Data source removed",
            resource_type="source",
            resource_name=name,
            actor=current_user,
        )


class DatasetIngestionService:
    """Handles dataset listing, manual registration, file upload, updates, and deletion."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = DatasetIngestionRepository(db)

    def list_datasets(
        self,
        *,
        search: str | None = None,
        status_filter: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> DatasetListResponse:
        items, total = self.repo.list_datasets(
            search=search,
            status=status_filter,
            limit=limit,
            offset=offset,
        )
        return DatasetListResponse(
            items=[DatasetSummaryItem.model_validate(item) for item in items],
            total=total,
        )

    def create_dataset(
        self,
        payload: DatasetCreateRequest,
        current_user: User,
    ) -> DatasetDetailResponse:
        dataset = Dataset(
            name=payload.name.strip(),
            source=payload.source.strip(),
            format=payload.format.strip().lower(),
            description=payload.description.strip() if payload.description else None,
            record_count=payload.record_count,
            size_bytes=payload.size_bytes,
            status=payload.status,
            data_source_id=payload.data_source_id,
            is_demo=False,
            owner_id=current_user.id,
        )
        created = self.repo.create(dataset)
        _record_audit(
            self.db,
            action="Dataset registered",
            resource_type="dataset",
            resource_name=created.name,
            actor=current_user,
            details=f"Registered {created.format.upper()} dataset from {created.source}.",
        )
        return self._to_detail(created)

    def upload_dataset(
        self,
        *,
        filename: str,
        raw_bytes: bytes,
        name: str | None,
        description: str | None,
        source_label: str,
        current_user: User,
    ) -> DatasetDetailResponse:
        parsed = parse_and_store_upload(filename, raw_bytes)
        dataset_name = (name.strip() if name and name.strip() else Path(filename).stem)

        dataset = Dataset(
            name=dataset_name[:160],
            source=source_label.strip() or "Direct File Upload",
            format=parsed.file_format,
            description=description.strip() if description else None,
            record_count=parsed.record_count,
            size_bytes=parsed.size_bytes,
            status="validated",
            storage_path=parsed.storage_path,
            columns_json=json.dumps(parsed.columns),
            is_demo=False,
            owner_id=current_user.id,
        )
        created = self.repo.create(dataset)
        _record_audit(
            self.db,
            action="Dataset uploaded",
            resource_type="dataset",
            resource_name=created.name,
            actor=current_user,
            details=(
                f"Uploaded {parsed.file_format.upper()} ({parsed.record_count} rows, "
                f"{len(parsed.columns)} columns inferred)."
            ),
        )
        return self._to_detail(created, preview_override=parsed.preview_rows)

    def get_dataset(self, dataset_id: UUID) -> DatasetDetailResponse:
        dataset = self.repo.get_by_id(dataset_id)
        if dataset is None:
            raise AppException(
                message="Dataset not found.",
                status_code=status.HTTP_404_NOT_FOUND,
                code="dataset_not_found",
            )
        return self._to_detail(dataset)

    def update_dataset(
        self,
        dataset_id: UUID,
        payload: DatasetUpdateRequest,
        current_user: User,
    ) -> DatasetDetailResponse:
        dataset = self.repo.get_by_id(dataset_id)
        if dataset is None:
            raise AppException(
                message="Dataset not found.",
                status_code=status.HTTP_404_NOT_FOUND,
                code="dataset_not_found",
            )

        if payload.name is not None:
            dataset.name = payload.name.strip()
        if payload.description is not None:
            dataset.description = payload.description.strip() or None
        if payload.status is not None:
            dataset.status = payload.status

        updated = self.repo.save(dataset)
        _record_audit(
            self.db,
            action="Dataset updated",
            resource_type="dataset",
            resource_name=updated.name,
            actor=current_user,
            details=f"Status: {updated.status}",
        )
        return self._to_detail(updated)

    def delete_dataset(self, dataset_id: UUID, current_user: User) -> None:
        dataset = self.repo.get_by_id(dataset_id)
        if dataset is None:
            raise AppException(
                message="Dataset not found.",
                status_code=status.HTTP_404_NOT_FOUND,
                code="dataset_not_found",
            )
        name = dataset.name
        storage_path = dataset.storage_path
        self.repo.delete(dataset)
        remove_stored_file(storage_path)
        _record_audit(
            self.db,
            action="Dataset deleted",
            resource_type="dataset",
            resource_name=name,
            actor=current_user,
        )

    @staticmethod
    def _to_detail(
        dataset: Dataset,
        preview_override: list[dict] | None = None,
    ) -> DatasetDetailResponse:
        columns: list[DatasetColumnSchema] = []
        if dataset.columns_json:
            try:
                raw_cols = json.loads(dataset.columns_json)
                columns = [DatasetColumnSchema(**c) for c in raw_cols]
            except (json.JSONDecodeError, TypeError):
                columns = []

        preview_rows = (
            preview_override
            if preview_override is not None
            else load_preview_rows(dataset.storage_path, dataset.format, limit=10)
        )
        return DatasetDetailResponse(
            id=dataset.id,
            name=dataset.name,
            source=dataset.source,
            format=dataset.format,
            description=dataset.description,
            record_count=dataset.record_count,
            size_bytes=dataset.size_bytes,
            status=dataset.status,
            data_source_id=dataset.data_source_id,
            is_demo=dataset.is_demo,
            columns=columns,
            preview_rows=preview_rows,
            created_at=dataset.created_at,
            updated_at=dataset.updated_at,
        )
