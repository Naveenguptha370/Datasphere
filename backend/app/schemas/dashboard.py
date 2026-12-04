"""Dashboard API response schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DashboardKpiSummary(BaseModel):
    """Aggregated KPI metrics derived from PostgreSQL tables."""

    total_datasets: int
    active_pipelines: int
    ml_models: int
    data_processed_gb: float
    total_records_processed: int
    has_demo_data: bool


class ProcessingSeriesPoint(BaseModel):
    """Single time-series data point for the Data Processing chart."""

    date: str
    records_processed: int
    volume_gb: float


class PipelineActivityItem(BaseModel):
    """Recent pipeline execution record shown in Pipeline Activity."""

    id: UUID
    pipeline_name: str
    status: str
    records_processed: int
    duration_seconds: int
    started_at: datetime
    is_demo: bool


class DashboardSummaryResponse(BaseModel):
    """Complete dashboard summary payload."""

    kpis: DashboardKpiSummary
    processing_history: list[ProcessingSeriesPoint]
    pipeline_activity: list[PipelineActivityItem]


class DatasetSummaryItem(BaseModel):
    """Dataset catalog item displayed on the Dashboard and Datasets views."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    source: str
    format: str
    record_count: int
    size_bytes: int
    status: str
    is_demo: bool
    updated_at: datetime
    created_at: datetime


class DatasetListResponse(BaseModel):
    """List response for dashboard datasets."""

    items: list[DatasetSummaryItem]
    total: int


class WorkspaceActivityItem(BaseModel):
    """Workspace event item shown in Recent Activity."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    action: str
    resource_type: str
    resource_name: str
    actor_name: str
    status: str
    details: str | None
    is_demo: bool
    created_at: datetime


class ActivityListResponse(BaseModel):
    """List response for workspace activity items."""

    items: list[WorkspaceActivityItem]
    total: int


class PipelineSummaryItem(BaseModel):
    """Pipeline definition metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    schedule: str
    status: str
    is_demo: bool
    updated_at: datetime
    created_at: datetime


class PipelineListResponse(BaseModel):
    """List response for pipelines."""

    items: list[PipelineSummaryItem]
    total: int


class MLModelSummaryItem(BaseModel):
    """Registered ML model metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    algorithm: str
    version: str
    status: str
    accuracy: float | None
    is_demo: bool
    updated_at: datetime
    created_at: datetime


class MLModelListResponse(BaseModel):
    """List response for registered ML models."""

    items: list[MLModelSummaryItem]
    total: int
