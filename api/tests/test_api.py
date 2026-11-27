import datetime as dt
from collections.abc import Sequence
from pathlib import Path

from fastapi.testclient import TestClient

from airly_api.cache import DayCache
from airly_api.fx import FxService, FxUnavailableError
from airly_api.main import create_app
from airly_api.models import Flight, FxRate, FxResponse
from airly_api.month import MonthService
from airly_api.places import PlacesIndex
from airly_api.providers.base import ProviderBlockedError
from tests.factories import make_flight

TODAY = dt.date(2026, 11, 26)
NOW = dt.datetime(2026, 11, 26, 12, 0, tzinfo=dt.UTC)


class FakeProvider:
    def __init__(self, error: Exception | None = None) -> None:
        self.error = error

    def search_day(self, origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> list[Flight]:
        if self.error is not None:
            raise self.error
        return [make_flight()]


class FakeFx(FxService):
    def __init__(self, error: Exception | None = None) -> None:
        self.error = error

    def get(self) -> FxResponse:
        if self.error is not None:
            raise self.error
        return FxResponse(
            tarjeta=FxRate(rate=1500.0, updated_at=NOW),
            oficial=FxRate(rate=1400.0, updated_at=NOW),
        )


def make_client(tmp_path: Path, provider: FakeProvider | None = None, fx: FxService | None = None) -> TestClient:
    places = PlacesIndex()
    cache = DayCache(tmp_path / "cache.sqlite", now=lambda: NOW)
    service = MonthService(provider or FakeProvider(), cache, places, today=lambda: TODAY, now=lambda: NOW)
    return TestClient(create_app(service, places, fx or FakeFx()))


def test_month_ok_camel_case(tmp_path: Path) -> None:
    response = make_client(tmp_path).get(
        "/api/month", params={"origin": "BUE", "destination": "MAD", "month": "2026-11"}
    )
    body = response.json()
    assert response.status_code == 200
    assert "fetchedAt" in body["days"][0]
    assert body["origin"]["airports"] == ["EZE", "AEP"]
    assert body["stale"] is False


def test_month_unknown_place_422(tmp_path: Path) -> None:
    response = make_client(tmp_path).get(
        "/api/month", params={"origin": "ZZZ", "destination": "MAD", "month": "2026-11"}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "UNKNOWN_PLACE"


def test_month_invalid_month_422(tmp_path: Path) -> None:
    response = make_client(tmp_path).get(
        "/api/month", params={"origin": "BUE", "destination": "MAD", "month": "2020-01"}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "INVALID_MONTH"


def test_month_blocked_503(tmp_path: Path) -> None:
    client = make_client(tmp_path, provider=FakeProvider(ProviderBlockedError("blocked")))
    response = client.get("/api/month", params={"origin": "BUE", "destination": "MAD", "month": "2026-11"})
    assert response.status_code == 503
    assert response.json()["code"] == "PROVIDER_BLOCKED"


def test_places_search(tmp_path: Path) -> None:
    response = make_client(tmp_path).get("/api/places", params={"q": "bue"})
    assert response.status_code == 200
    assert response.json()[0]["code"] == "BUE"


def test_places_requires_query(tmp_path: Path) -> None:
    assert make_client(tmp_path).get("/api/places", params={"q": ""}).status_code == 422


def test_fx_ok(tmp_path: Path) -> None:
    response = make_client(tmp_path).get("/api/fx/usd-ars")
    assert response.status_code == 200
    assert response.json()["tarjeta"]["rate"] == 1500.0
    assert "updatedAt" in response.json()["oficial"]


def test_fx_unavailable_503(tmp_path: Path) -> None:
    response = make_client(tmp_path, fx=FakeFx(FxUnavailableError("down"))).get("/api/fx/usd-ars")
    assert response.status_code == 503
    assert response.json()["code"] == "FX_UNAVAILABLE"


def test_health(tmp_path: Path) -> None:
    assert make_client(tmp_path).get("/api/health").json() == {"status": "ok"}
