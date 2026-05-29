from fastapi.testclient import TestClient

TRADES_URL = "/trades/"

SAMPLE_TRADE = {
    "symbol": "aapl",
    "side": "long",
    "quantity": 10,
    "entry_price": 150.0,
    "entry_date": "2024-01-15T09:30:00Z",
}


# --- create ---

def test_create_trade(client: TestClient, auth_headers: dict):
    response = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers)
    assert response.status_code == 201
    body = response.json()
    assert body["symbol"] == "AAPL"  # uppercased by validator
    assert body["side"] == "long"
    assert body["quantity"] == 10
    assert body["pnl"] is None  # open trade
    assert "id" in body


def test_create_trade_requires_auth(client: TestClient):
    response = client.post(TRADES_URL, json=SAMPLE_TRADE)
    assert response.status_code == 401


# --- list ---

def test_list_trades_empty(client: TestClient, auth_headers: dict):
    response = client.get(TRADES_URL, headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == []


def test_list_trades_returns_own_only(client: TestClient, auth_headers: dict):
    client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers)

    # second user
    client.post("/auth/register", json={"email": "other@example.com", "password": "pass"})
    other_token = client.post("/auth/login", data={"username": "other@example.com", "password": "pass"}).json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}
    client.post(TRADES_URL, json=SAMPLE_TRADE, headers=other_headers)

    response = client.get(TRADES_URL, headers=auth_headers)
    assert len(response.json()) == 1


# --- get by id ---

def test_get_trade(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]
    response = client.get(f"{TRADES_URL}{trade_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["id"] == trade_id


def test_get_trade_other_user_returns_404(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]

    client.post("/auth/register", json={"email": "other@example.com", "password": "pass"})
    other_token = client.post("/auth/login", data={"username": "other@example.com", "password": "pass"}).json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}

    response = client.get(f"{TRADES_URL}{trade_id}", headers=other_headers)
    assert response.status_code == 404


# --- update ---

def test_update_trade_closes_it(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]
    response = client.patch(
        f"{TRADES_URL}{trade_id}",
        json={"exit_price": 160.0, "exit_date": "2024-01-20T15:00:00Z"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["exit_price"] == 160.0
    assert body["pnl"] == 100.0  # (160 - 150) * 10


def test_update_trade_other_user_returns_404(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]

    client.post("/auth/register", json={"email": "other@example.com", "password": "pass"})
    other_token = client.post("/auth/login", data={"username": "other@example.com", "password": "pass"}).json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}

    response = client.patch(f"{TRADES_URL}{trade_id}", json={"notes": "nope"}, headers=other_headers)
    assert response.status_code == 404


# --- delete ---

def test_delete_trade(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]
    response = client.delete(f"{TRADES_URL}{trade_id}", headers=auth_headers)
    assert response.status_code == 204
    assert client.get(f"{TRADES_URL}{trade_id}", headers=auth_headers).status_code == 404


def test_delete_trade_other_user_returns_404(client: TestClient, auth_headers: dict):
    trade_id = client.post(TRADES_URL, json=SAMPLE_TRADE, headers=auth_headers).json()["id"]

    client.post("/auth/register", json={"email": "other@example.com", "password": "pass"})
    other_token = client.post("/auth/login", data={"username": "other@example.com", "password": "pass"}).json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}

    response = client.delete(f"{TRADES_URL}{trade_id}", headers=other_headers)
    assert response.status_code == 404


# --- pnl ---

def test_pnl_short_trade(client: TestClient, auth_headers: dict):
    short_trade = {**SAMPLE_TRADE, "side": "short", "exit_price": 140.0, "exit_date": "2024-01-20T15:00:00Z"}
    body = client.post(TRADES_URL, json=short_trade, headers=auth_headers).json()
    assert body["pnl"] == 100.0  # (150 - 140) * 10
