from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_criar_e_obter_item():
    r = client.post("/items/", json={"nome": "Café", "preco": 12.5})
    assert r.status_code == 201
    item_id = r.json()["id"]

    r = client.get(f"/items/{item_id}")
    assert r.status_code == 200
    assert r.json()["nome"] == "Café"


def test_item_inexistente():
    assert client.get("/items/9999").status_code == 404


def test_validacao_preco():
    r = client.post("/items/", json={"nome": "X", "preco": -1})
    assert r.status_code == 422
