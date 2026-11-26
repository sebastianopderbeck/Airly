import datetime as dt
import logging
from collections.abc import Callable, Sequence

from fli.models import (
    Airline as FliAirline,
)
from fli.models import (
    Airport,
    FlightResult,
    FlightSearchFilters,
    FlightSegment,
    MaxStops,
    PassengerInfo,
    SeatType,
    SortBy,
)
from fli.search import SearchFlights
from fli.search.exceptions import SearchClientError, SearchRejectedError

from airly_api.models import Airline, Endpoint, Flight, Layover, Leg
from airly_api.places import PlacesIndex
from airly_api.providers.base import ProviderBlockedError, ProviderDayError

logger = logging.getLogger(__name__)

CURRENCY = "USD"
LANGUAGE = "es-419"
COUNTRY = "AR"
MAX_STOPS = 1
TOP_N = 100
SUSPICIOUS_RESULT_COUNT = 40
BLOCK_MARKERS = ("Verifying", "throttled", "unsupported")


def to_airline(airline: FliAirline) -> Airline:
    return Airline(code=airline.name.lstrip("_"), name=airline.value)


def to_flight(
    result: FlightResult,
    day: dt.date,
    booking_url: str,
    country_of: Callable[[str], str],
) -> Flight | None:
    if result.price is None or result.stops > MAX_STOPS or not result.legs:
        return None
    first, last = result.legs[0], result.legs[-1]
    legs = [
        Leg(
            airline=to_airline(leg.airline),
            flight_number=leg.flight_number,
            from_=leg.departure_airport.name,
            to=leg.arrival_airport.name,
            depart_at=leg.departure_datetime,
            arrive_at=leg.arrival_datetime,
        )
        for leg in result.legs
    ]
    flight_ids = [f"{leg.airline.code}{leg.flight_number}" for leg in legs]
    return Flight(
        id="|".join([day.isoformat(), *flight_ids]),
        price=round(result.price),
        duration_minutes=result.duration,
        stops=result.stops,
        self_transfer=result.self_transfer,
        departure=Endpoint(
            airport=first.departure_airport.name,
            country=country_of(first.departure_airport.name),
            at=first.departure_datetime,
        ),
        arrival=Endpoint(
            airport=last.arrival_airport.name,
            country=country_of(last.arrival_airport.name),
            at=last.arrival_datetime,
        ),
        legs=legs,
        layovers=[Layover(airport=item.airport.name, duration_minutes=item.duration) for item in result.layovers],
        booking_url=booking_url,
    )


def is_blocking(error: SearchClientError) -> bool:
    if isinstance(error, SearchRejectedError):
        return True
    return any(marker in str(error) for marker in BLOCK_MARKERS)


class GoogleFlightsProvider:
    def __init__(self, places: PlacesIndex, client: SearchFlights | None = None) -> None:
        self._places = places
        self._client = client or SearchFlights()

    def search_day(self, origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> list[Flight]:
        filters = self._build_filters(origins, destinations, day)
        try:
            results = self._client.search(filters, top_n=TOP_N, currency=CURRENCY, language=LANGUAGE, country=COUNTRY)
        except SearchClientError as error:
            if is_blocking(error):
                raise ProviderBlockedError(str(error)) from error
            raise ProviderDayError(str(error)) from error
        flights = self._to_flights(results or [], day)
        if len(results or []) >= SUSPICIOUS_RESULT_COUNT and not any(flight.stops == 0 for flight in flights):
            logger.warning("Google Flights returned %d results without nonstops on %s", len(results), day.isoformat())
        return sorted(flights, key=lambda flight: flight.price)

    def _build_filters(self, origins: Sequence[str], destinations: Sequence[str], day: dt.date) -> FlightSearchFilters:
        segment = FlightSegment(
            departure_airport=[[Airport[code], 0] for code in origins],
            arrival_airport=[[Airport[code], 0] for code in destinations],
            travel_date=day.isoformat(),
        )
        return FlightSearchFilters(
            passenger_info=PassengerInfo(adults=1),
            flight_segments=[segment],
            stops=MaxStops.ONE_STOP_OR_FEWER,
            seat_type=SeatType.ECONOMY,
            sort_by=SortBy.CHEAPEST,
        )

    def _to_flights(self, results: Sequence[object], day: dt.date) -> list[Flight]:
        flights: list[Flight] = []
        for result in results:
            if not isinstance(result, FlightResult):
                continue
            url = self._client.build_flight_booking_url(result, currency=CURRENCY, language=LANGUAGE, country=COUNTRY)
            flight = to_flight(result, day, url, self._places.country_of)
            if flight is not None:
                flights.append(flight)
        return flights
