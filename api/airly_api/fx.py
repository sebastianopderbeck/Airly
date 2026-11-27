import datetime as dt
import threading
from collections.abc import Callable

import httpx

from airly_api.models import FxRate, FxResponse

DOLARAPI_BASE = "https://dolarapi.com/v1/dolares"
DEFAULT_TTL = dt.timedelta(hours=1)
REQUEST_TIMEOUT_SECONDS = 10


class FxUnavailableError(Exception):
    pass


def utc_now() -> dt.datetime:
    return dt.datetime.now(dt.UTC)


class FxService:
    def __init__(
        self,
        client: httpx.Client,
        ttl: dt.timedelta = DEFAULT_TTL,
        now: Callable[[], dt.datetime] = utc_now,
    ) -> None:
        self._client = client
        self._ttl = ttl
        self._now = now
        self._lock = threading.Lock()
        self._cached: FxResponse | None = None
        self._fetched_at: dt.datetime | None = None

    def get(self) -> FxResponse:
        with self._lock:
            current = self._now()
            if self._cached is not None and self._fetched_at is not None and current - self._fetched_at <= self._ttl:
                return self._cached
            self._cached = FxResponse(tarjeta=self._fetch("tarjeta"), oficial=self._fetch("oficial"))
            self._fetched_at = current
            return self._cached

    def _fetch(self, casa: str) -> FxRate:
        try:
            response = self._client.get(f"{DOLARAPI_BASE}/{casa}", timeout=REQUEST_TIMEOUT_SECONDS)
            response.raise_for_status()
            payload = response.json()
            return FxRate(
                rate=float(payload["venta"]),
                updated_at=dt.datetime.fromisoformat(payload["fechaActualizacion"]),
            )
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as error:
            raise FxUnavailableError(f"dolarapi {casa} unavailable") from error
