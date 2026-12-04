"""Dashboard service assembling real database aggregations for the UI."""

from sqlalchemy.orm import Session

from app.repositories.dashboard_repository import DashboardRepository
from app.repositories.dataset_repository import DatasetRepository
from app.schemas.dashboard import (
    ActivityListResponse,
    DashboardKpiSummary,
    DashboardSummaryResponse,
    DatasetListResponse,
    DatasetSummaryItem,
    MLModelListResponse,
    MLModelSummaryItem,
    PipelineActivityItem,
    PipelineListResponse,
    PipelineSummaryItem,
    ProcessingSeriesPoint,
    WorkspaceActivityItem,
)


class DashboardService:
    """Coordinates repository queries for Dashboard endpoints."""

    def __init__(self, db: Session) -> None:
        self.datasets = DatasetRepository(db)
        self.dashboard = DashboardRepository(db)

    def get_summary(self) -> DashboardSummaryResponse:
        """Compute live KPI totals, processing history, and recent pipeline activity."""
        total_datasets = self.datasets.count_all()
        active_pipelines = self.dashboard.count_active_pipelines()
        ml_models = self.dashboard.count_ml_models()
        total_bytes, total_records = self.dashboard.sum_processing_totals()
        has_demo = self.datasets.has_demo_datasets() or self.dashboard.has_demo_records()

        history_rows = self.dashboard.get_processing_history()
        pipeline_rows = self.dashboard.list_recent_pipeline_runs(limit=6)

        return DashboardSummaryResponse(
            kpis=DashboardKpiSummary(
                total_datasets=total_datasets,
                active_pipelines=active_pipelines,
                ml_models=ml_models,
                data_processed_gb=round(total_bytes / (1024**3), 2),
                total_records_processed=total_records,
                has_demo_data=has_demo,
            ),
            processing_history=[ProcessingSeriesPoint(**row) for row in history_rows],
            pipeline_activity=[PipelineActivityItem(**row) for row in pipeline_rows],
        )

    def get_datasets(
        self,
        *,
        limit: int = 10,
        search: str | None = None,
        status: str | None = None,
    ) -> DatasetListResponse:
        """Fetch recent datasets with optional filtering."""
        items, total = self.datasets.list_recent(limit=limit, search=search, status=status)
        return DatasetListResponse(
            items=[DatasetSummaryItem.model_validate(item) for item in items],
            total=total,
        )

    def get_activities(self, *, limit: int = 10) -> ActivityListResponse:
        """Fetch recent workspace activity events."""
        items, total = self.dashboard.list_recent_activities(limit=limit)
        return ActivityListResponse(
            items=[WorkspaceActivityItem.model_validate(item) for item in items],
            total=total,
        )

    def get_pipelines(self, *, limit: int = 25) -> PipelineListResponse:
        """Fetch registered pipelines."""
        items, total = self.dashboard.list_pipelines(limit=limit)
        return PipelineListResponse(
            items=[PipelineSummaryItem.model_validate(item) for item in items],
            total=total,
        )

    def get_models(
        self,
        *,
        limit: int = 25,
        status: str | None = None,
    ) -> MLModelListResponse:
        """Fetch registered ML models."""
        items, total = self.dashboard.list_models(limit=limit, status=status)
        return MLModelListResponse(
            items=[MLModelSummaryItem.model_validate(item) for item in items],
            total=total,
        )
