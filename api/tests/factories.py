import datetime as dt
from typing import Any

from airly_api.models import Airline, Endpoint, Flight, Leg


def make_flight(**overrides: Any) -> Flight:
    depart_at = dt.datetime(2027, 3, 6, 22, 0)
    arrive_at = dt.datetime(2027, 3, 7, 14, 30)
    values: dict[str, Any] = {
        "id": "AR1132-2027-03-06",
        "price": 850,
        "duration_minutes": 750,
        "stops": 0,
        "self_transfer": False,
        "departure": Endpoint(airport="EZE", country="AR", at=depart_at),
        "arrival": Endpoint(airport="MAD", country="ES", at=arrive_at),
        "legs": [
            Leg(
                airline=Airline(code="AR", name="Aerolineas Argentinas"),
                flight_number="1132",
                from_="EZE",
                to="MAD",
                depart_at=depart_at,
                arrive_at=arrive_at,
            )
        ],
        "layovers": [],
        "booking_url": "https://www.google.com/travel/flights",
    }
    values.update(overrides)
    return Flight(**values)
