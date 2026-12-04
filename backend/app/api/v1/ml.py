"""ML Workbench and Model Registry API endpoints."""

from uuid import UUID

from fastapi import APIRouter, status

from app.api.dependencies import CurrentUser, DbSession
from app.modules.ml.schemas import PromoteModelRequest, TrainModelRequest
from app.modules.ml.service import MlService
from app.schemas.dashboard import MLModelSummaryItem

router = APIRouter(prefix="/ml", tags=["Machine Learning"])


@router.post("/train", response_model=MLModelSummaryItem, status_code=status.HTTP_201_CREATED)
def train_model(
    payload: TrainModelRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> MLModelSummaryItem:
    """Train and register a new ML model run on a selected dataset."""
    return MlService(db).train_model(payload, current_user)


@router.post("/models/{model_id}/promote", response_model=MLModelSummaryItem)
def promote_model(
    model_id: UUID,
    payload: PromoteModelRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> MLModelSummaryItem:
    """Update an ML model's lifecycle stage (staging, production, archived)."""
    return MlService(db).promote_model(model_id, payload, current_user)
