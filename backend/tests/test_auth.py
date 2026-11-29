import pytest
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token

def test_password_hashing():
    raw = "SecureSecretPass123!"
    hashed = get_password_hash(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_jwt_token_generation_and_decoding():
    token = create_access_token(subject="analyst_test", role="AML Analyst")
    assert isinstance(token, str)
    
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "analyst_test"
    assert payload["role"] == "AML Analyst"

def test_login_api_success(client):
    response = client.post("/api/auth/login", json={
        "username_or_email": "admin",
        "password": "Password123!"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["username"] == "admin"
    assert data["user"]["role"] == "Admin"

def test_login_api_invalid_password(client):
    response = client.post("/api/auth/login", json={
        "username_or_email": "admin",
        "password": "IncorrectPassword"
    })
    assert response.status_code == 401

def test_create_compliance_user(client, admin_token):
    unique_suffix = "test_officer_42"
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.post(
        "/api/admin/users/create",
        headers=headers,
        json={
            "username": f"officer_{unique_suffix}",
            "email": f"officer_{unique_suffix}@compliance.amlshield.io",
            "password": "Password123!",
            "full_name": "Compliance Testing Officer",
            "role": "AML Analyst",
            "department": "Financial Crime Compliance",
            "is_active": True
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["username"] == f"officer_{unique_suffix}"
    assert data["role"] == "AML Analyst"
    assert data["is_active"] is True
