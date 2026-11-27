import pytest
from fli.models import Airport

from airly_api.models import Place
from airly_api.places import METRO_AREAS, PlacesIndex
from tests.factories import make_flight


@pytest.fixture(scope="module")
def index():
    return PlacesIndex()


def test_resolve_metro_area(index):
    assert index.resolve("BUE") == Place(
        type="city", code="BUE", name="Buenos Aires", airports=["EZE", "AEP"], country="AR"
    )


def test_resolve_airport_case_insensitive(index):
    place = index.resolve("mad")
    assert (place.type, place.code, place.airports, place.country) == ("airport", "MAD", ["MAD"], "ES")


def test_resolve_unknown_returns_none(index):
    assert index.resolve("ZZZ") is None


def test_search_accent_insensitive_cities_first(index):
    results = index.search("sao")
    assert results[0].code == "SAO"
    assert any(p.code == "GRU" for p in results)


def test_search_by_airport_name(index):
    assert "EZE" in [p.code for p in index.search("pistarini")]


def test_country_of(index):
    assert index.country_of("EZE") == "AR"


def test_metro_airports_exist_in_fli():
    assert all(code in Airport.__members__ for _, codes in METRO_AREAS.values() for code in codes)


def test_flight_serializes_camel_case():
    flight_json = make_flight().model_dump(by_alias=True, mode="json")
    assert {"durationMinutes", "selfTransfer", "bookingUrl"} <= flight_json.keys()
    assert "from" in flight_json["legs"][0]


def test_search_ranks_exact_airport_code_first(index):
    first_airport = next(place for place in index.search("mad") if place.type == "airport")
    assert first_airport.code == "MAD"
