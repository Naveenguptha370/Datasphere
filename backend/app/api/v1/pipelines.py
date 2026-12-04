"""Pipeline orchestration and execution endpoints."""

from uuid import UUID

from fastapi import APIRouter, Response, status

from app.api.dependencies import CurrentUser, DbSession
from app.modules.pipelines.schemas import (
    PipelineCreateRequest,
    PipelineExecuteRequest,
    PipelineExecuteResponse,
)
from app.modules.pipelines.service import PipelineOrchestrationService
from app.schemas.dashboard import PipelineListResponse, PipelineSummaryItem

router = APIRouter(prefix="/pipelines", tags=["Pipelines"])


@router.get("", response_model=PipelineListResponse)
def list_pipelines(_current_user: CurrentUser, db: DbSession) -> PipelineListResponse:
    """List all registered ETL/ELT pipelines."""
    return PipelineOrchestrationService(db).list_pipelines()


@router.post("", response_model=PipelineSummaryItem, status_code=status.HTTP_201_CREATED)
def create_pipeline(
    payload: PipelineCreateRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> PipelineSummaryItem:
    """Create a new ETL/ELT pipeline definition."""
    return PipelineOrchestrationService(db).create_pipeline(payload, current_user)


@router.post("/{pipeline_id}/run", response_model=PipelineExecuteResponse)
def run_pipeline(
    pipeline_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
    payload: PipelineExecuteRequest | None = None,
) -> PipelineExecuteResponse:
    """Trigger an immediate pipeline execution run."""
    return PipelineOrchestrationService(db).execute_pipeline(
        pipeline_id,
        payload or PipelineExecuteRequest(),
        current_user,
    )


@router.delete("/{pipeline_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pipeline(
    pipeline_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    """Delete a pipeline and its execution history."""
    PipelineOrchestrationService(db).delete_pipeline(pipeline_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
