"""Integration tests for user registration, login, and /api/v1/auth/me."""

from fastapi.testclient import TestClient


def test_register_login_and_me_flow(client: TestClient) -> None:
    register_payload = {
        "email": "Data.Lead@datasphere.io",
        "full_name": "Meera Nair",
        "password": "SecurePassword123!",
        "workspace_name": "Platform Intelligence",
    }
    reg_res = client.post("/api/v1/auth/register", json=register_payload)
    assert reg_res.status_code == 201
    reg_body = reg_res.json()
    assert reg_body["token_type"] == "bearer"
    assert reg_body["access_token"]
    assert reg_body["user"]["email"] == "data.lead@datasphere.io"
    assert reg_body["user"]["full_name"] == "Meera Nair"
    assert reg_body["user"]["workspace_name"] == "Platform Intelligence"
    assert "hashed_password" not in reg_body["user"]

    # Duplicate email must return 409 Conflict
    dup_res = client.post("/api/v1/auth/register", json=register_payload)
    assert dup_res.status_code == 409
    assert dup_res.json()["error"]["code"] == "email_already_exists"

    # Login with valid credentials
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "data.lead@datasphere.io", "password": "SecurePassword123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Protected /me endpoint returns current user
    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "data.lead@datasphere.io"


def test_login_invalid_credentials_and_missing_token(client: TestClient) -> None:
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@datasphere.io", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["error"]["code"] == "invalid_credentials"

    unauth_me = client.get("/api/v1/auth/me")
    assert unauth_me.status_code == 401

    bad_token_me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not.a.jwt"},
    )
    assert bad_token_me.status_code == 401
