import pytest
from httpx import AsyncClient
from pydantic import ValidationError

from app.schemas.user import UserLogin


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("email", "password", "role"),
    [
        ("alice@example.com", "Alice@123!", "customer"),
        ("admin@invcrate.dev", "Admin@1234!", "admin"),
    ],
)
async def test_login_succeeds_for_seeded_users(
    client: AsyncClient,
    email: str,
    password: str,
    role: str,
) -> None:
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["token_type"] == "bearer"
    assert body["role"] == role


@pytest.mark.asyncio
async def test_login_wrong_password_returns_401(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "wrong-password"},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_auth_me_succeeds_with_valid_bearer_token(client: AsyncClient) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Alice@123!"},
    )
    token = login.json()["access_token"]

    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "alice@example.com"
    assert body["role"] == "customer"
    assert body["is_active"] is True
    assert "hashed_password" not in body


@pytest.mark.asyncio
async def test_auth_me_without_token_returns_401(client: AsyncClient) -> None:
    response = await client.get("/api/v1/auth/me")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_auth_me_with_invalid_token_returns_401(client: AsyncClient) -> None:
    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-token"},
    )

    assert response.status_code == 401


def test_user_login_accepts_any_password_string() -> None:
    try:
        login = UserLogin(email="alice@example.com", password="short")
    except ValidationError as exc:
        pytest.fail(f"UserLogin rejected a password string during parsing: {exc}")

    assert login.password == "short"
