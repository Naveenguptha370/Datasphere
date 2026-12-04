"""AI Metadata Assistant API endpoint."""

from fastapi import APIRouter

from app.api.dependencies import CurrentUser, DbSession
from app.schemas.assistant import AssistantQueryRequest, AssistantQueryResponse
from app.services.assistant_service import AssistantService

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


@router.post("/query", response_model=AssistantQueryResponse)
def query_assistant(
    payload: AssistantQueryRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> AssistantQueryResponse:
    """Answer natural-language questions grounded in live workspace database records."""
    return AssistantService(db).answer(payload, current_user)
