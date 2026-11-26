import datetime as dt
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

from airly_api.cache import DayCache, day_key
from airly_api.models import DayResult
from tests.factories import make_flight

DAY = dt.date(2027, 3, 6)
START = dt.datetime(2027, 1, 1, 12, 0, tzinfo=dt.UTC)


class FakeClock:
    def __init__(self) -> None:
        self.current = START

    def __call__(self) -> dt.datetime:
        return self.current

    def advance(self, delta: dt.timedelta) -> None:
        self.current += delta


def make_result(status: str = "ok", flights_count: int = 1, day: dt.date = DAY) -> DayResult:
    flights = [make_flight(id=f"F{i}") for i in range(flights_count)]
    return DayResult(date=day, status=status, fetched_at=START, flights=flights)


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock()


@pytest.fixture
def cache(tmp_path: Path, clock: FakeClock) -> DayCache:
    return DayCache(tmp_path / "nested" / "cache.db", now=clock)


def test_get_returns_fresh_result(cache: DayCache) -> None:
    result = make_result()
    cache.put("k", result)
    assert cache.get("k") == result


def test_get_returns_none_for_unknown_key(cache: DayCache) -> None:
    assert cache.get("missing") is None


def test_get_expires_after_ttl(cache: DayCache, clock: FakeClock) -> None:
    cache.put("k", make_result())
    clock.advance(dt.timedelta(hours=6, seconds=1))
    assert cache.get("k") is None


def test_get_allow_expired_returns_expired_result(cache: DayCache, clock: FakeClock) -> None:
    result = make_result()
    cache.put("k", result)
    clock.advance(dt.timedelta(days=3))
    assert cache.get("k", allow_expired=True) == result


def test_get_keeps_result_at_ttl_boundary(cache: DayCache, clock: FakeClock) -> None:
    result = make_result()
    cache.put("k", result)
    clock.advance(dt.timedelta(hours=6))
    assert cache.get("k") == result


@pytest.mark.parametrize("payload", ['{"date": "2027-03-06", "status": "unknown"}', "not json"])
def test_get_treats_unreadable_payload_as_miss(cache: DayCache, tmp_path: Path, payload: str) -> None:
    with sqlite3.connect(tmp_path / "nested" / "cache.db") as connection:
        connection.execute(
            "INSERT INTO day_results (key, payload_json, fetched_at) VALUES (?, ?, ?)",
            ("k", payload, START.isoformat()),
        )
    assert cache.get("k") is None
    assert cache.get("k", allow_expired=True) is None


def test_put_overwrites(cache: DayCache) -> None:
    cache.put("k", make_result(flights_count=1))
    second = make_result(status="empty", flights_count=0)
    cache.put("k", second)
    assert cache.get("k") == second


def test_day_key_format() -> None:
    assert day_key(["EZE", "AEP"], ["MAD"], DAY) == "AEP,EZE|MAD|2027-03-06"


def test_day_key_is_order_insensitive() -> None:
    assert day_key(["EZE", "AEP"], ["MAD"], DAY) == day_key(["aep", "eze"], ["mad"], DAY)


@pytest.mark.parametrize("status", ["error", "past"])
def test_put_rejects_non_cacheable_status(cache: DayCache, status: str) -> None:
    with pytest.raises(ValueError):
        cache.put("k", make_result(status=status))


def test_concurrent_puts_from_threads(cache: DayCache) -> None:
    keys = [f"k{i}" for i in range(8)]
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(lambda key: cache.put(key, make_result()), keys))
    assert all(cache.get(key) is not None for key in keys)
