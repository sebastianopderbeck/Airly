import calendar
import datetime as dt
import re
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

from airly_api.cache import CACHEABLE_STATUSES, DayCache, day_key, utc_now
from airly_api.models import DayResult, MonthResponse, Place
from airly_api.places import PlacesIndex
from airly_api.providers.base import (
    FlightProvider,
    ProviderBlockedError,
    ProviderDayError,
)

MONTH_PATTERN = re.compile(r"^(\d{4})-(\d{2})$")
MONTHS_AHEAD = 11
DEFAULT_WORKERS = 4
BLOCKED_REASON = "blocked"
UNKNOWN_REASON = "unknown"


class InvalidMonthError(ValueError):
    pass


class UnknownPlaceError(ValueError):
    pass


def parse_month(month: str, today: dt.date) -> tuple[int, int]:
    match = MONTH_PATTERN.match(month)
    if match is None:
        raise InvalidMonthError(f"invalid month '{month}'")
    year, number = int(match.group(1)), int(match.group(2))
    if not 1 <= number <= 12:
        raise InvalidMonthError(f"invalid month '{month}'")
    offset = (year - today.year) * 12 + (number - today.month)
    if not 0 <= offset <= MONTHS_AHEAD:
        raise InvalidMonthError(f"month '{month}' is out of range")
    return year, number


def month_days(year: int, month: int) -> list[dt.date]:
    last_day = calendar.monthrange(year, month)[1]
    return [dt.date(year, month, day) for day in range(1, last_day + 1)]


class MonthService:
    def __init__(
        self,
        provider: FlightProvider,
        cache: DayCache,
        places: PlacesIndex,
        workers: int = DEFAULT_WORKERS,
        today: Callable[[], dt.date] = dt.date.today,
        now: Callable[[], dt.datetime] = utc_now,
    ) -> None:
        self._provider = provider
        self._cache = cache
        self._places = places
        self._workers = workers
        self._today = today
        self._now = now

    def get_month(self, origin: str, destination: str, month: str, refresh: bool = False) -> MonthResponse:
        origin_place = self._resolve(origin)
        destination_place = self._resolve(destination)
        today = self._today()
        year, number = parse_month(month, today)
        results: dict[dt.date, DayResult] = {}
        pending: list[dt.date] = []
        for day in month_days(year, number):
            if day < today:
                results[day] = DayResult(date=day, status="past", fetched_at=None, flights=[])
                continue
            cached = None if refresh else self._cache.get(self._key(origin_place, destination_place, day))
            if cached is None:
                pending.append(day)
            else:
                results[day] = cached
        fetched = self._fetch(origin_place, destination_place, pending)
        fallbacks = self._saved_results(origin_place, destination_place, fetched)
        results.update(fetched)
        results.update(fallbacks)
        self._ensure_something_to_show(fetched, results)
        stale = self._is_stale(fetched, fallbacks)
        return MonthResponse(
            origin=origin_place,
            destination=destination_place,
            month=month,
            currency="USD",
            stale=stale,
            days=[results[day] for day in sorted(results)],
        )

    def _resolve(self, code: str) -> Place:
        place = self._places.resolve(code)
        if place is None:
            raise UnknownPlaceError(f"unknown place '{code}'")
        return place

    @staticmethod
    def _key(origin: Place, destination: Place, day: dt.date) -> str:
        return day_key(origin.airports, destination.airports, day)

    def _fetch(self, origin: Place, destination: Place, days: list[dt.date]) -> dict[dt.date, DayResult]:
        if not days:
            return {}
        with ThreadPoolExecutor(max_workers=self._workers) as executor:
            outcomes = list(executor.map(lambda day: self._fetch_day(origin, destination, day), days))
        return dict(zip(days, outcomes, strict=True))

    def _fetch_day(self, origin: Place, destination: Place, day: dt.date) -> DayResult:
        fetched_at = self._now()
        try:
            flights = self._provider.search_day(origin.airports, destination.airports, day)
        except ProviderBlockedError:
            return DayResult(date=day, status="error", fetched_at=fetched_at, flights=[], error=BLOCKED_REASON)
        except ProviderDayError as error:
            reason = str(error) or UNKNOWN_REASON
            return DayResult(date=day, status="error", fetched_at=fetched_at, flights=[], error=reason)
        status = "ok" if flights else "empty"
        result = DayResult(date=day, status=status, fetched_at=fetched_at, flights=flights)
        self._cache.put(self._key(origin, destination, day), result)
        return result

    def _saved_results(
        self, origin: Place, destination: Place, fetched: dict[dt.date, DayResult]
    ) -> dict[dt.date, DayResult]:
        saved: dict[dt.date, DayResult] = {}
        for day, result in fetched.items():
            if result.status != "error":
                continue
            cached = self._cache.get(self._key(origin, destination, day), allow_expired=True)
            if cached is not None:
                saved[day] = cached
        return saved

    @staticmethod
    def _ensure_something_to_show(fetched: dict[dt.date, DayResult], results: dict[dt.date, DayResult]) -> None:
        all_blocked = bool(fetched) and all(result.error == BLOCKED_REASON for result in fetched.values())
        has_saved = any(result.status in CACHEABLE_STATUSES for result in results.values())
        if all_blocked and not has_saved:
            raise ProviderBlockedError("all days blocked and nothing cached")

    @staticmethod
    def _is_stale(fetched: dict[dt.date, DayResult], fallbacks: dict[dt.date, DayResult]) -> bool:
        return bool(fallbacks) or any(result.error == BLOCKED_REASON for result in fetched.values())
