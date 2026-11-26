import datetime as dt
import logging
from typing import Any, cast

import pytest
from fli.models import (
    Airline as FliAirline,
)
from fli.models import (
    Airport,
    FlightLeg,
    FlightResult,
    MaxStops,
    SeatType,
)
from fli.models import (
    Layover as FliLayover,
)
from fli.search import SearchFlights
from fli.search.exceptions import (
    SearchParseError,
    SearchRejectedError,
    SearchTimeoutError,
)

from airly_api.models import Airline, Layover
from airly_api.places import PlacesIndex
from airly_api.providers.base import ProviderBlockedError, ProviderDayError
from airly_api.providers.google_flights import GoogleFlightsProvider, to_flight

DAY = dt.date(2027, 3, 6)
COUNTRIES = {"EZE": "AR", "AEP": "AR", "MAD": "ES", "GRU": "BR"}


def country_of(iata: str) -> str:
    return COUNTRIES.get(iata, "")


def make_leg(airline: FliAirline, number: str, origin: Airport, destination: Airport, hour: int) -> FlightLeg:
    return FlightLeg(
        airline=airline,
        flight_number=number,
        departure_airport=origin,
        arrival_airport=destination,
        departure_datetime=dt.datetime(2027, 3, 6, hour, 0),
        arrival_datetime=dt.datetime(2027, 3, 6, hour + 5, 0),
        duration=300,
    )


def make_one_stop(price: float | None = 519.6, stops: int = 1) -> FlightResult:
    return FlightResult(
        legs=[
            make_leg(FliAirline.LA, "8064", Airport.EZE, Airport.GRU, 1),
            make_leg(FliAirline.LA, "704", Airport.GRU, Airport.MAD, 8),
        ],
        price=price,
        currency="USD",
        duration=900,
        stops=stops,
        layovers=[FliLayover(airport=Airport.GRU, duration=135)],
        self_transfer=False,
    )


def make_nonstop(price: float) -> FlightResult:
    return FlightResult(
        legs=[make_leg(FliAirline.LA, "1", Airport.EZE, Airport.MAD, 1)],
        price=price,
        currency="USD",
        duration=600,
        stops=0,
        layovers=[],
        self_transfer=False,
    )


class FakeClient:
    def __init__(self, results: Any = None, error: Exception | None = None) -> None:
        self.results = results
        self.error = error
        self.search_calls: list[tuple[Any, dict[str, Any]]] = []
        self.url_calls: list[tuple[Any, dict[str, Any]]] = []

    def search(self, filters: Any, **kwargs: Any) -> Any:
        self.search_calls.append((filters, kwargs))
        if self.error:
            raise self.error
        return self.results

    def build_flight_booking_url(self, result: Any, **kwargs: Any) -> str:
        self.url_calls.append((result, kwargs))
        return "https://www.google.com/travel/flights/booking?tfs=x"


def make_provider(client: FakeClient) -> GoogleFlightsProvider:
    return GoogleFlightsProvider(PlacesIndex({}), client=cast(SearchFlights, client))


def test_maps_one_stop_itinerary() -> None:
    flight = to_flight(make_one_stop(), DAY, "https://x", country_of)

    assert flight is not None
    assert flight.id == "2027-03-06|LA8064|LA704"
    assert flight.price == 520
    assert flight.stops == 1
    assert flight.layovers == [Layover(airport="GRU", duration_minutes=135)]
    assert flight.departure.country == "AR"
    assert flight.arrival.country == "ES"
    assert flight.departure.airport == "EZE"
    assert flight.arrival.airport == "MAD"
    assert flight.legs[0].airline == Airline(code="LA", name=FliAirline.LA.value)
    assert flight.booking_url == "https://x"


def test_drops_price_unknown() -> None:
    assert to_flight(make_one_stop(price=None), DAY, "https://x", country_of) is None


def test_drops_two_stops() -> None:
    assert to_flight(make_one_stop(stops=2), DAY, "https://x", country_of) is None


def test_airline_code_strips_enum_prefix() -> None:
    result = make_one_stop()
    result.legs[0] = make_leg(FliAirline._0B, "1", Airport.EZE, Airport.GRU, 1)

    flight = to_flight(result, DAY, "https://x", country_of)

    assert flight is not None
    assert flight.legs[0].airline.code == "0B"


def test_search_day_builds_filters_and_sorts() -> None:
    client = FakeClient([make_nonstop(900.0), make_one_stop(519.6), make_nonstop(700.0)])

    flights = make_provider(client).search_day(["EZE", "AEP"], ["MAD"], DAY)

    filters, kwargs = client.search_calls[0]
    segment = filters.flight_segments[0]
    assert filters.stops == MaxStops.ONE_STOP_OR_FEWER
    assert filters.seat_type == SeatType.ECONOMY
    assert {entry[0] for entry in segment.departure_airport} == {Airport.EZE, Airport.AEP}
    assert {entry[0] for entry in segment.arrival_airport} == {Airport.MAD}
    assert segment.travel_date == "2027-03-06"
    assert kwargs["currency"] == "USD"
    assert kwargs["language"] == "es-419"
    assert kwargs["country"] == "AR"
    assert [flight.price for flight in flights] == [520, 700, 900]
    assert client.url_calls[0][1] == {"currency": "USD", "language": "es-419", "country": "AR"}


def test_search_day_none_returns_empty() -> None:
    assert make_provider(FakeClient(None)).search_day(["EZE"], ["MAD"], DAY) == []


def test_rejected_raises_blocked() -> None:
    provider = make_provider(FakeClient(error=SearchRejectedError(13)))

    with pytest.raises(ProviderBlockedError):
        provider.search_day(["EZE"], ["MAD"], DAY)


def test_bot_check_message_raises_blocked() -> None:
    error = SearchParseError('Google served its "Verifying..." bot check page')

    with pytest.raises(ProviderBlockedError):
        make_provider(FakeClient(error=error)).search_day(["EZE"], ["MAD"], DAY)


def test_timeout_raises_day_error() -> None:
    with pytest.raises(ProviderDayError):
        make_provider(FakeClient(error=SearchTimeoutError("t"))).search_day(["EZE"], ["MAD"], DAY)


def test_warns_when_many_results_and_no_nonstop(caplog: pytest.LogCaptureFixture) -> None:
    client = FakeClient([make_one_stop(500.0 + index) for index in range(40)])

    with caplog.at_level(logging.WARNING):
        make_provider(client).search_day(["EZE"], ["MAD"], DAY)

    assert "2027-03-06" in caplog.text


def test_maps_unknown_self_transfer_and_layovers_from_live_results() -> None:
    result = make_nonstop(700).model_copy(update={"self_transfer": None, "layovers": None})
    flight = to_flight(result, DAY, "https://x", country_of)

    assert flight is not None
    assert flight.self_transfer is False
    assert flight.layovers == []
