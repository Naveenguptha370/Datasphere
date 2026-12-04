"""Authentication API endpoints."""

from fastapi import APIRouter, status

from app.api.dependencies import CurrentUser, DbSession
from app.schemas.user import (
    AuthTokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: UserRegisterRequest, db: DbSession) -> AuthTokenResponse:
    """Register a new DataSphere user account."""
    return AuthService(db).register(payload)


@router.post("/login", response_model=AuthTokenResponse)
def login(payload: UserLoginRequest, db: DbSession) -> AuthTokenResponse:
    """Authenticate an existing user and return a JWT bearer token."""
    return AuthService(db).login(payload)


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: CurrentUser) -> UserResponse:
    """Return the authenticated user's profile."""
    return UserResponse.model_validate(current_user)
