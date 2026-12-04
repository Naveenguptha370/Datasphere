"""Data Quality Profiling & Cleaning API endpoints."""

from uuid import UUID

from fastapi import APIRouter

from app.api.dependencies import CurrentUser, DbSession
from app.modules.quality.schemas import (
    DataCleanRequest,
    DataCleanResponse,
    DatasetProfileResponse,
)
from app.modules.quality.service import QualityService

router = APIRouter(prefix="/quality", tags=["Data Quality"])


@router.post("/profile/{dataset_id}", response_model=DatasetProfileResponse)
def profile_dataset(
    dataset_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> DatasetProfileResponse:
    """Compute column-level statistical profile for a dataset."""
    return QualityService(db).profile_dataset(dataset_id, current_user)


@router.post("/clean/{dataset_id}", response_model=DataCleanResponse)
def clean_dataset(
    dataset_id: UUID,
    payload: DataCleanRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> DataCleanResponse:
    """Execute cleaning rules on a dataset and record the cleaned output."""
    return QualityService(db).clean_dataset(dataset_id, payload, current_user)
