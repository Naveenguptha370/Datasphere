"""Dataset CRUD and file upload ingestion API endpoints."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, Response, UploadFile, status

from app.api.dependencies import CurrentUser, DbSession
from app.modules.ingestion.schemas import (
    DatasetCreateRequest,
    DatasetDetailResponse,
    DatasetUpdateRequest,
)
from app.modules.ingestion.service import DatasetIngestionService
from app.schemas.dashboard import DatasetListResponse

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.get("", response_model=DatasetListResponse)
def list_datasets(
    _current_user: CurrentUser,
    db: DbSession,
    search: str | None = Query(default=None, max_length=120),
    status_filter: str | None = Query(default=None, alias="status", max_length=40),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> DatasetListResponse:
    """List cataloged datasets with pagination and filtering."""
    return DatasetIngestionService(db).list_datasets(
        search=search,
        status_filter=status_filter,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=DatasetDetailResponse, status_code=status.HTTP_201_CREATED)
def create_dataset(
    payload: DatasetCreateRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> DatasetDetailResponse:
    """Register a dataset entry in the catalog."""
    return DatasetIngestionService(db).create_dataset(payload, current_user)


@router.post(
    "/upload",
    response_model=DatasetDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_dataset_file(
    current_user: CurrentUser,
    db: DbSession,
    file: Annotated[UploadFile, File(...)],
    name: Annotated[str | None, Form()] = None,
    description: Annotated[str | None, Form()] = None,
    source: Annotated[str, Form()] = "Direct File Upload",
) -> DatasetDetailResponse:
    """Upload a CSV, JSON, or JSONL file, infer schema, and register a dataset."""
    raw_bytes = await file.read()
    return DatasetIngestionService(db).upload_dataset(
        filename=file.filename or "uploaded_dataset.csv",
        raw_bytes=raw_bytes,
        name=name,
        description=description,
        source_label=source,
        current_user=current_user,
    )


@router.get("/{dataset_id}", response_model=DatasetDetailResponse)
def get_dataset(
    dataset_id: UUID,
    _current_user: CurrentUser,
    db: DbSession,
) -> DatasetDetailResponse:
    """Fetch dataset metadata, inferred schema, and sample preview rows."""
    return DatasetIngestionService(db).get_dataset(dataset_id)


@router.patch("/{dataset_id}", response_model=DatasetDetailResponse)
def update_dataset(
    dataset_id: UUID,
    payload: DatasetUpdateRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> DatasetDetailResponse:
    """Update dataset name, description, or lifecycle status."""
    return DatasetIngestionService(db).update_dataset(dataset_id, payload, current_user)


@router.delete("/{dataset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dataset(
    dataset_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    """Delete a dataset and any associated uploaded file."""
    DatasetIngestionService(db).delete_dataset(dataset_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
