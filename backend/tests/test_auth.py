def test_register_and_login_success(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Karthik Reddy",
            "email": "karthik@example.com",
            "password": "Password123!",
        },
    )
    assert reg.status_code == 201
    body = reg.get_json()
    assert "access_token" in body["data"]
    assert "password" not in body["data"]["user"]
    assert "password_hash" not in body["data"]["user"]

    login = client.post(
        "/api/auth/login",
        json={"email": "karthik@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200
    assert "refresh_token" in login.get_json()["data"]


def test_duplicate_registration_fails(client):
    payload = {"name": "Ananya", "email": "ananya@example.com", "password": "Password123!"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    dup = client.post("/api/auth/register", json=payload)
    assert dup.status_code == 409


def test_invalid_login_rejected(client):
    client.post(
        "/api/auth/register",
        json={"name": "Ravi", "email": "ravi@example.com", "password": "Password123!"},
    )
    res = client.post(
        "/api/auth/login",
        json={"email": "ravi@example.com", "password": "WrongPassword"},
    )
    assert res.status_code == 401


def test_protected_route_requires_jwt(client):
    res = client.get("/api/tasks")
    assert res.status_code == 401


def test_logout_revokes_token_and_refresh_works(client):
    reg = client.post(
        "/api/auth/register",
        json={"name": "Sneha", "email": "sneha@example.com", "password": "Password123!"},
    )
    data = reg.get_json()["data"]
    access_headers = {"Authorization": f"Bearer {data['access_token']}"}
    refresh_headers = {"Authorization": f"Bearer {data['refresh_token']}"}

    assert client.get("/api/auth/me", headers=access_headers).status_code == 200

    refresh_res = client.post("/api/auth/refresh", headers=refresh_headers)
    assert refresh_res.status_code == 200
    assert "access_token" in refresh_res.get_json()["data"]

    logout_res = client.post("/api/auth/logout", headers=access_headers)
    assert logout_res.status_code == 200

    # Revoked token can no longer access protected route
    assert client.get("/api/auth/me", headers=access_headers).status_code == 401
