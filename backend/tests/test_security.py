"""Unit tests for password hashing and JWT access-token security helpers."""

from datetime import timedelta

import pytest
from jwt import InvalidTokenError

from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hashing_and_verification() -> None:
    plain = "StrongEnterprisePass!2026"
    hashed = hash_password(plain)

    assert hashed != plain
    assert hashed.startswith("$2")
    assert verify_password(plain, hashed) is True
    assert verify_password("wrong-password", hashed) is False
    assert verify_password(plain, "not-a-valid-bcrypt-hash") is False


def test_jwt_create_and_decode_roundtrip() -> None:
    token, expires_in = create_access_token(
        subject="user-123",
        extra_claims={"email": "architect@datasphere.local", "role": "admin"},
    )
    assert expires_in > 0

    claims = decode_access_token(token)
    assert claims["sub"] == "user-123"
    assert claims["email"] == "architect@datasphere.local"
    assert claims["role"] == "admin"
    assert claims["type"] == "access"


def test_expired_jwt_raises_invalid_token_error() -> None:
    expired_token, _ = create_access_token(
        subject="user-123",
        expires_delta=timedelta(seconds=-10),
    )
    with pytest.raises(InvalidTokenError):
        decode_access_token(expired_token)
