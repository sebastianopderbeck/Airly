from fastapi.testclient import TestClient

from airly_api.main import create_app


def test_health():
    client = TestClient(create_app())
    assert client.get("/api/health").json() == {"status": "ok"}
