import datetime as dt
import sqlite3
from collections.abc import Callable, Iterator, Sequence
from contextlib import closing, contextmanager
from pathlib import Path

from pydantic import ValidationError

from airly_api.models import DayResult

CACHEABLE_STATUSES = frozenset({"ok", "empty"})
DEFAULT_TTL = dt.timedelta(hours=6)
BUSY_TIMEOUT_SECONDS = 30


def utc_now() -> dt.datetime:
    return dt.datetime.now(dt.UTC)


def day_key(origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> str:
    origin_part = ",".join(sorted(code.upper() for code in origins))
    destination_part = ",".join(sorted(code.upper() for code in destinations))
    return f"{origin_part}|{destination_part}|{day.isoformat()}"


class DayCache:
    def __init__(
        self,
        path: Path,
        ttl: dt.timedelta = DEFAULT_TTL,
        now: Callable[[], dt.datetime] = utc_now,
    ) -> None:
        self._path = path
        self._ttl = ttl
        self._now = now
        path.parent.mkdir(parents=True, exist_ok=True)
        with self._connection() as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS day_results (key TEXT PRIMARY KEY, payload_json TEXT, fetched_at TEXT)"
            )

    @contextmanager
    def _connection(self) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(self._path, timeout=BUSY_TIMEOUT_SECONDS)
        with closing(connection), connection:
            yield connection

    def get(self, key: str, allow_expired: bool = False) -> DayResult | None:
        with self._connection() as connection:
            row = connection.execute(
                "SELECT payload_json, fetched_at FROM day_results WHERE key = ?", (key,)
            ).fetchone()
        if row is None:
            return None
        payload_json, stored_at = row
        if not allow_expired and self._now() - dt.datetime.fromisoformat(stored_at) > self._ttl:
            return None
        try:
            return DayResult.model_validate_json(payload_json)
        except ValidationError:
            return None

    def put(self, key: str, result: DayResult) -> None:
        if result.status not in CACHEABLE_STATUSES:
            raise ValueError(f"status '{result.status}' is not cacheable")
        with self._connection() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO day_results (key, payload_json, fetched_at) VALUES (?, ?, ?)",
                (key, result.model_dump_json(), self._now().isoformat()),
            )
