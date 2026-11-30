from fastapi.testclient import TestClient

from app.main import app
from fit import __version__

client = TestClient(app)


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": __version__}


def test_compare():
    response = client.post(
        "/compare",
        json={
            "reference": {"허리": 38, "총장": 105, "허벅지": 30},
            "product": {"허리": 38.5, "총장": 101, "허벅지": 31.5},
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["summary"] == "총장 많이 작음, 허벅지 조금 큼"
    assert body["items"]["허리"] == {"diff_cm": 0.5, "summary": "거의 비슷함"}


def test_compare_rejects_invalid_body():
    response = client.post("/compare", json={"reference": {"허리": "abc"}})

    assert response.status_code == 422


def test_vercel_entry_serves_api_under_prefix():
    from api.index import app as vercel_app

    vercel_client = TestClient(vercel_app)

    assert vercel_client.get("/api/health").json()["status"] == "ok"
    assert vercel_client.get("/health").status_code == 404
