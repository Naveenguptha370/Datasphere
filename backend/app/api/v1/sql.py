"""Read-only SQL Workspace execution endpoint."""

from fastapi import APIRouter

from app.api.dependencies import CurrentUser, DbSession
from app.schemas.sql import SqlExecuteRequest, SqlExecuteResponse
from app.services.sql_service import SqlService

router = APIRouter(prefix="/sql", tags=["SQL Workspace"])


@router.post("/execute", response_model=SqlExecuteResponse)
def execute_sql_query(
    payload: SqlExecuteRequest,
    _current_user: CurrentUser,
    db: DbSession,
) -> SqlExecuteResponse:
    """Execute a validated read-only SELECT query against workspace tables."""
    result = SqlService(db).execute_readonly(payload.query)
    return SqlExecuteResponse(**result)
