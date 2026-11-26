import datetime as dt
from collections.abc import Sequence
from typing import Protocol

from airly_api.models import Flight


class ProviderBlockedError(Exception):
    pass


class ProviderDayError(Exception):
    pass


class FlightProvider(Protocol):
    def search_day(self, origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> list[Flight]: ...
