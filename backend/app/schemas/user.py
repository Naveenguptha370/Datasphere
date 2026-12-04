"""User and authentication Pydantic schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegisterRequest(BaseModel):
    """Payload for registering a new DataSphere user."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=8, max_length=128)
    workspace_name: str = Field(default="Enterprise Analytics", min_length=2, max_length=120)


class UserLoginRequest(BaseModel):
    """Payload for authenticating with email and password."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    """Public representation of a DataSphere user (never exposes password hashes)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    full_name: str
    role: str
    workspace_name: str
    is_active: bool
    created_at: datetime


class AuthTokenResponse(BaseModel):
    """JWT authentication response containing bearer token and user profile."""

    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse
