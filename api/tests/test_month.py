import datetime as dt
from collections.abc import Callable, Sequence
from pathlib import Path

import pytest

from airly_api.cache import DayCache
from airly_api.models import Flight
from airly_api.month import (
    InvalidMonthError,
    MonthService,
    UnknownPlaceError,
    parse_month,
)
from airly_api.places import PlacesIndex
from airly_api.providers.base import ProviderBlockedError, ProviderDayError
from tests.factories import make_flight

TODAY = dt.date(2026, 11, 26)
NOW = dt.datetime(2026, 11, 26, 12, 0, tzinfo=dt.UTC)


class FakeProvider:
    def __init__(self, script: dict[dt.date, list[Flight] | Exception] | None = None) -> None:
        self.script = script or {}
        self.calls: list[tuple[list[str], list[str], dt.date]] = []

    def search_day(self, origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> list[Flight]:
        self.calls.append((list(origins), list(destinations), day))
        outcome = self.script.get(day, [make_flight()])
        if isinstance(outcome, Exception):
            raise outcome
        return outcome


@pytest.fixture
def places() -> PlacesIndex:
    return PlacesIndex()


class FakeClock:
    def __init__(self) -> None:
        self.current = NOW

    def __call__(self) -> dt.datetime:
        return self.current


def make_service(
    provider: FakeProvider,
    places: PlacesIndex,
    tmp_path: Path,
    clock: Callable[[], dt.datetime] = lambda: NOW,
) -> MonthService:
    cache = DayCache(tmp_path / "cache.sqlite", now=clock)
    return MonthService(provider, cache, places, today=lambda: TODAY, now=clock)


def test_parse_month_bounds() -> None:
    assert parse_month("2026-11", TODAY) == (2026, 11)
    assert parse_month("2027-10", TODAY) == (2027, 10)
    for invalid in ("2027-11", "2026-10", "2026-13", "abc"):
        with pytest.raises(InvalidMonthError):
            parse_month(invalid, TODAY)


def test_past_days_not_fetched(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider()
    response = make_service(provider, places, tmp_path).get_month("EZE", "MAD", "2026-11")
    assert [day.status for day in response.days[:25]] == ["past"] * 25
    assert len(provider.calls) == 5
    assert sorted(call[2].day for call in provider.calls) == [26, 27, 28, 29, 30]
    assert [day.date.day for day in response.days] == list(range(1, 31))


def test_ok_and_empty_statuses(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider({dt.date(2026, 11, 27): []})
    response = make_service(provider, places, tmp_path).get_month("EZE", "MAD", "2026-11")
    statuses = {day.date.day: day.status for day in response.days}
    assert statuses[26] == "ok"
    assert statuses[27] == "empty"
    assert response.stale is False
    assert response.currency == "USD"
    assert response.days[-1].fetched_at == NOW


def test_uses_cache_within_ttl(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider()
    service = make_service(provider, places, tmp_path)
    service.get_month("EZE", "MAD", "2026-11")
    provider.calls.clear()
    service.get_month("EZE", "MAD", "2026-11")
    assert provider.calls == []


def test_refresh_bypasses_cache(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider()
    service = make_service(provider, places, tmp_path)
    service.get_month("EZE", "MAD", "2026-11")
    provider.calls.clear()
    service.get_month("EZE", "MAD", "2026-11", refresh=True)
    assert len(provider.calls) == 5


def test_day_error_isolated_and_not_cached(places: PlacesIndex, tmp_path: Path) -> None:
    failing = dt.date(2026, 11, 28)
    provider = FakeProvider({failing: ProviderDayError("timeout")})
    service = make_service(provider, places, tmp_path)
    response = service.get_month("EZE", "MAD", "2026-11")
    by_day = {day.date.day: day for day in response.days}
    assert by_day[28].status == "error"
    assert by_day[28].error == "timeout"
    assert all(by_day[d].status == "ok" for d in (26, 27, 29, 30))
    provider.calls.clear()
    provider.script = {}
    service.get_month("EZE", "MAD", "2026-11")
    assert [call[2] for call in provider.calls] == [failing]


def test_all_blocked_without_cache_raises(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider({dt.date(2026, 11, d): ProviderBlockedError() for d in range(26, 31)})
    with pytest.raises(ProviderBlockedError):
        make_service(provider, places, tmp_path).get_month("EZE", "MAD", "2026-11")


def test_all_blocked_with_cache_returns_stale(places: PlacesIndex, tmp_path: Path) -> None:
    late_days = [dt.date(2026, 11, d) for d in (28, 29, 30)]
    provider = FakeProvider({day: ProviderDayError("timeout") for day in late_days})
    service = make_service(provider, places, tmp_path)
    service.get_month("EZE", "MAD", "2026-11")
    provider.script = {day: ProviderBlockedError() for day in late_days}
    response = service.get_month("EZE", "MAD", "2026-11")
    by_day = {day.date.day: day for day in response.days}
    assert response.stale is True
    assert [by_day[d].status for d in (26, 27)] == ["ok", "ok"]
    assert all(by_day[d].status == "error" and by_day[d].error == "blocked" for d in (28, 29, 30))


def test_refresh_with_partial_block_keeps_cached_days_and_marks_stale(places: PlacesIndex, tmp_path: Path) -> None:
    cached_flight = make_flight(id="cached", price=500)
    provider = FakeProvider({dt.date(2026, 11, d): [cached_flight] for d in range(26, 31)})
    service = make_service(provider, places, tmp_path)
    service.get_month("EZE", "MAD", "2026-11")
    provider.script = {dt.date(2026, 11, d): ProviderBlockedError() for d in (28, 29, 30)}
    response = service.get_month("EZE", "MAD", "2026-11", refresh=True)
    by_day = {day.date.day: day for day in response.days}
    assert response.stale is True
    assert all(by_day[d].status == "ok" for d in range(26, 31))
    assert [by_day[d].flights[0].id for d in (28, 29, 30)] == ["cached"] * 3
    assert by_day[26].flights[0].id != "cached"


def test_refresh_with_day_error_keeps_cached_day_and_marks_stale(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider()
    service = make_service(provider, places, tmp_path)
    service.get_month("EZE", "MAD", "2026-11")
    provider.script = {dt.date(2026, 11, 28): ProviderDayError("timeout")}
    response = service.get_month("EZE", "MAD", "2026-11", refresh=True)
    by_day = {day.date.day: day for day in response.days}
    assert response.stale is True
    assert by_day[28].status == "ok"


def test_partial_block_on_uncached_days_marks_stale(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider({dt.date(2026, 11, d): ProviderBlockedError() for d in (28, 29, 30)})
    response = make_service(provider, places, tmp_path).get_month("EZE", "MAD", "2026-11")
    by_day = {day.date.day: day for day in response.days}
    assert response.stale is True
    assert [by_day[d].status for d in (26, 27)] == ["ok", "ok"]
    assert all(by_day[d].error == "blocked" for d in (28, 29, 30))


def test_expired_row_is_used_as_fallback_when_blocked(places: PlacesIndex, tmp_path: Path) -> None:
    clock = FakeClock()
    provider = FakeProvider()
    service = make_service(provider, places, tmp_path, clock)
    service.get_month("EZE", "MAD", "2026-11")
    clock.current = NOW + dt.timedelta(hours=7)
    provider.calls.clear()
    provider.script = {dt.date(2026, 11, d): ProviderBlockedError() for d in range(26, 31)}
    response = service.get_month("EZE", "MAD", "2026-11")
    by_day = {day.date.day: day for day in response.days}
    assert len(provider.calls) == 5
    assert response.stale is True
    assert all(by_day[d].status == "ok" and by_day[d].fetched_at == NOW for d in range(26, 31))


def test_unknown_place_raises(places: PlacesIndex, tmp_path: Path) -> None:
    service = make_service(FakeProvider(), places, tmp_path)
    with pytest.raises(UnknownPlaceError):
        service.get_month("ZZZ", "MAD", "2026-11")
    with pytest.raises(UnknownPlaceError):
        service.get_month("EZE", "ZZZ", "2026-11")


def test_resolves_city_airports(places: PlacesIndex, tmp_path: Path) -> None:
    provider = FakeProvider()
    make_service(provider, places, tmp_path).get_month("BUE", "MAD", "2026-11")
    assert provider.calls[0][0] == ["EZE", "AEP"]
    assert provider.calls[0][1] == ["MAD"]
