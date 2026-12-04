"""Data Sources API endpoints."""

from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.api.dependencies import CurrentUser, DbSession
from app.modules.ingestion.schemas import (
    DataSourceCreateRequest,
    DataSourceListResponse,
    DataSourceResponse,
    DataSourceTestResponse,
)
from app.modules.ingestion.service import DataSourceService

router = APIRouter(prefix="/sources", tags=["Data Sources"])


@router.get("", response_model=DataSourceListResponse)
def list_data_sources(
    _current_user: CurrentUser,
    db: DbSession,
    connector_type: str | None = Query(default=None, max_length=40),
    search: str | None = Query(default=None, max_length=120),
) -> DataSourceListResponse:
    """List configured data source connectors."""
    return DataSourceService(db).list_sources(connector_type=connector_type, search=search)


@router.post("", response_model=DataSourceResponse, status_code=status.HTTP_201_CREATED)
def create_data_source(
    payload: DataSourceCreateRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> DataSourceResponse:
    """Register a new data source connector."""
    return DataSourceService(db).create_source(payload, current_user)


@router.post("/{source_id}/test", response_model=DataSourceTestResponse)
def test_data_source(
    source_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> DataSourceTestResponse:
    """Validate connector parameters and update last tested status."""
    return DataSourceService(db).test_source(source_id, current_user)


@router.delete("/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_data_source(
    source_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    """Delete a configured data source connector."""
    DataSourceService(db).delete_source(source_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
