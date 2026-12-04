from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_returns_expected_envelope() -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "code": 200,
        "message": "SpeakUp backend is running",
        "data": {"status": "healthy"},
    }


def test_unknown_route_uses_unified_error_envelope() -> None:
    response = client.get("/api/v1/not-exists")

    assert response.status_code == 404
    body = response.json()
    assert body["code"] == 404
    assert body["message"] == "Not Found"
    assert body["data"] is None