"""Dashboard API endpoints backed by live database queries."""

from fastapi import APIRouter, Query

from app.api.dependencies import CurrentUser, DbSession
from app.schemas.dashboard import (
    ActivityListResponse,
    DashboardSummaryResponse,
    DatasetListResponse,
    MLModelListResponse,
    PipelineListResponse,
)
from app.services.dashboard_service import DashboardService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    _current_user: CurrentUser,
    db: DbSession,
) -> DashboardSummaryResponse:
    """Return live KPI counts, processing history, and recent pipeline executions."""
    return DashboardService(db).get_summary()


@router.get("/activity", response_model=ActivityListResponse)
def get_dashboard_activity(
    _current_user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=10, ge=1, le=50),
) -> ActivityListResponse:
    """Return recent workspace activity events."""
    return DashboardService(db).get_activities(limit=limit)


@router.get("/datasets", response_model=DatasetListResponse)
def get_dashboard_datasets(
    _current_user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=10, ge=1, le=100),
    search: str | None = Query(default=None, max_length=120),
    status: str | None = Query(default=None, max_length=40),
) -> DatasetListResponse:
    """Return recent datasets with optional search and status filtering."""
    return DashboardService(db).get_datasets(limit=limit, search=search, status=status)


@router.get("/pipelines", response_model=PipelineListResponse)
def get_dashboard_pipelines(
    _current_user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=25, ge=1, le=100),
) -> PipelineListResponse:
    """Return registered ETL/ELT pipelines."""
    return DashboardService(db).get_pipelines(limit=limit)


@router.get("/models", response_model=MLModelListResponse)
def get_dashboard_models(
    _current_user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=25, ge=1, le=100),
    status: str | None = Query(default=None, max_length=40),
) -> MLModelListResponse:
    """Return registered ML models."""
    return DashboardService(db).get_models(limit=limit, status=status)
