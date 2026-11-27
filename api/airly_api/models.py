import datetime as dt
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Airline(ApiModel):
    code: str
    name: str


class Endpoint(ApiModel):
    airport: str
    country: str
    at: dt.datetime


class Leg(ApiModel):
    airline: Airline
    flight_number: str
    from_: str = Field(alias="from")
    to: str
    depart_at: dt.datetime
    arrive_at: dt.datetime


class Layover(ApiModel):
    airport: str
    duration_minutes: int


class Flight(ApiModel):
    id: str
    price: int
    duration_minutes: int
    stops: int
    self_transfer: bool
    departure: Endpoint
    arrival: Endpoint
    legs: list[Leg]
    layovers: list[Layover]
    booking_url: str


DayStatus = Literal["ok", "empty", "error", "past"]


class DayResult(ApiModel):
    date: dt.date
    status: DayStatus
    fetched_at: dt.datetime | None
    flights: list[Flight]
    error: str | None = None


class Place(ApiModel):
    type: Literal["city", "airport"]
    code: str
    name: str
    airports: list[str]
    country: str


class MonthResponse(ApiModel):
    origin: Place
    destination: Place
    month: str
    currency: Literal["USD"]
    stale: bool
    days: list[DayResult]


class FxRate(ApiModel):
    rate: float
    updated_at: dt.datetime


class FxResponse(ApiModel):
    tarjeta: FxRate
    oficial: FxRate
