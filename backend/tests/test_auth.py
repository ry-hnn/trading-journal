import pytest
from fastapi.testclient import TestClient

REGISTER_URL = "/auth/register"
LOGIN_URL = "/auth/login"

VALID_EMAIL = "test@example.com"
VALID_PASSWORD = "securepassword123"


def test_register_success(client: TestClient):
    response = client.post(REGISTER_URL, json={"email": VALID_EMAIL, "password": VALID_PASSWORD})
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == VALID_EMAIL
    assert body["is_active"] is True
    assert "hashed_password" not in body


def test_register_duplicate_email(client: TestClient):
    client.post(REGISTER_URL, json={"email": VALID_EMAIL, "password": VALID_PASSWORD})
    response = client.post(REGISTER_URL, json={"email": VALID_EMAIL, "password": "different"})
    assert response.status_code == 400


def test_register_invalid_email(client: TestClient):
    response = client.post(REGISTER_URL, json={"email": "not-an-email", "password": VALID_PASSWORD})
    assert response.status_code == 422


def test_login_success(client: TestClient):
    client.post(REGISTER_URL, json={"email": VALID_EMAIL, "password": VALID_PASSWORD})
    response = client.post(LOGIN_URL, data={"username": VALID_EMAIL, "password": VALID_PASSWORD})
    assert response.status_code == 200
    body = response.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"


def test_login_wrong_password(client: TestClient):
    client.post(REGISTER_URL, json={"email": VALID_EMAIL, "password": VALID_PASSWORD})
    response = client.post(LOGIN_URL, data={"username": VALID_EMAIL, "password": "wrongpassword"})
    assert response.status_code == 401


def test_login_unknown_email(client: TestClient):
    response = client.post(LOGIN_URL, data={"username": "nobody@example.com", "password": VALID_PASSWORD})
    assert response.status_code == 401
