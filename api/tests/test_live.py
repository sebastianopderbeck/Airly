from datetime import date, timedelta

import pytest

from airly_api.places import PlacesIndex
from airly_api.providers.google_flights import GoogleFlightsProvider

BOOKING_PREFIX = "https://www.google.com/travel/flights/booking?tfs="


@pytest.mark.live
def test_live_single_day_search() -> None:
    provider = GoogleFlightsProvider(PlacesIndex())
    flights = provider.search_day(["EZE", "AEP"], ["MAD"], date.today() + timedelta(days=90))
    assert len(flights) >= 1
    assert all(flight.booking_url.startswith(BOOKING_PREFIX) for flight in flights)
