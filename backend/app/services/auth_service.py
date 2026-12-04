"""Authentication service for registration, login, and token validation."""

from uuid import UUID

from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models.activity import WorkspaceActivity
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    AuthTokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)


class AuthService:
    """Handles user lifecycle, password verification, and JWT issuance."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

    def register(self, payload: UserRegisterRequest) -> AuthTokenResponse:
        """Register a new user account and issue a bearer token."""
        existing = self.users.get_by_email(payload.email)
        if existing is not None:
            raise ConflictException(
                message="An account with this email address already exists",
                code="email_already_exists",
            )

        hashed = hash_password(payload.password)
        user = self.users.create(
            email=payload.email,
            full_name=payload.full_name,
            hashed_password=hashed,
            workspace_name=payload.workspace_name,
        )

        # Record real user onboarding event in workspace_activities
        activity = WorkspaceActivity(
            action="User registered",
            resource_type="workspace",
            resource_name=user.workspace_name,
            actor_name=user.full_name,
            status="success",
            details=f"Account created for {user.email}",
            is_demo=False,
            user_id=user.id,
        )
        self.db.add(activity)
        self.db.commit()

        return self._build_token_response(user)

    def login(self, payload: UserLoginRequest) -> AuthTokenResponse:
        """Authenticate user credentials and return a bearer token."""
        user = self.users.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedException(
                message="Invalid email address or password",
                code="invalid_credentials",
            )

        if not user.is_active:
            raise UnauthorizedException(
                message="This user account has been deactivated",
                code="account_inactive",
            )

        return self._build_token_response(user)

    def get_current_user(self, token: str) -> User:
        """Validate a bearer token and resolve the corresponding active user."""
        try:
            claims = decode_access_token(token)
            user_id = UUID(str(claims["sub"]))
        except (InvalidTokenError, ValueError, KeyError) as exc:
            raise UnauthorizedException(
                message="Invalid or expired access token",
                code="invalid_token",
            ) from exc

        user = self.users.get_by_id(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedException(
                message="User account not found or inactive",
                code="invalid_token",
            )
        return user

    @staticmethod
    def _build_token_response(user: User) -> AuthTokenResponse:
        token, expires_in = create_access_token(
            subject=str(user.id),
            extra_claims={"email": user.email, "role": user.role},
        )
        return AuthTokenResponse(
            access_token=token,
            token_type="bearer",
            expires_in=expires_in,
            user=UserResponse.model_validate(user),
        )
