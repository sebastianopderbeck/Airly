import unicodedata
from collections.abc import Mapping
from typing import TypedDict

import airportsdata
from fli.models import Airport

from airly_api.models import Place

METRO_AREAS: dict[str, tuple[str, list[str]]] = {
    "BUE": ("Buenos Aires", ["EZE", "AEP"]),
    "SAO": ("São Paulo", ["GRU", "CGH", "VCP"]),
    "RIO": ("Río de Janeiro", ["GIG", "SDU"]),
    "NYC": ("Nueva York", ["JFK", "EWR", "LGA"]),
    "CHI": ("Chicago", ["ORD", "MDW"]),
    "WAS": ("Washington", ["IAD", "DCA", "BWI"]),
    "LON": ("Londres", ["LHR", "LGW", "STN", "LTN", "LCY", "SEN"]),
    "PAR": ("París", ["CDG", "ORY", "BVA"]),
    "MIL": ("Milán", ["MXP", "LIN", "BGY"]),
    "ROM": ("Roma", ["FCO", "CIA"]),
    "MOW": ("Moscú", ["SVO", "DME", "VKO"]),
    "STO": ("Estocolmo", ["ARN", "BMA", "NYO"]),
    "TYO": ("Tokio", ["HND", "NRT"]),
}

METRO_COUNTRIES: dict[str, str] = {
    "BUE": "AR",
    "SAO": "BR",
    "RIO": "BR",
    "NYC": "US",
    "CHI": "US",
    "WAS": "US",
    "LON": "GB",
    "PAR": "FR",
    "MIL": "IT",
    "ROM": "IT",
    "MOW": "RU",
    "STO": "SE",
    "TYO": "JP",
}


class AirportInfo(TypedDict):
    name: str
    city: str
    country: str


def normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(char for char in decomposed if not unicodedata.combining(char)).lower()


def load_airports() -> dict[str, AirportInfo]:
    return {
        iata: AirportInfo(name=info["name"], city=info["city"], country=info["country"])
        for iata, info in airportsdata.load("IATA").items()
        if iata in Airport.__members__
    }


class PlacesIndex:
    def __init__(self, airports: Mapping[str, AirportInfo] | None = None) -> None:
        self._airports: Mapping[str, AirportInfo] = load_airports() if airports is None else airports

    def resolve(self, code: str) -> Place | None:
        key = code.upper()
        if key in METRO_AREAS:
            return self._metro_place(key)
        if key in self._airports:
            return self._airport_place(key)
        return None

    def search(self, query: str, limit: int = 8) -> list[Place]:
        needle = normalize(query.strip())
        if not needle:
            return []
        cities = [
            self._metro_place(code)
            for code, (name, _) in METRO_AREAS.items()
            if code.lower().startswith(needle) or normalize(name).startswith(needle)
        ]
        ranked = sorted(
            (
                (rank, iata)
                for iata, info in self._airports.items()
                if (rank := self._airport_rank(iata, info, needle)) is not None
            ),
            key=lambda entry: entry[0],
        )
        airports = [self._airport_place(iata) for _, iata in ranked]
        return (cities + airports)[:limit]

    @staticmethod
    def _airport_rank(iata: str, info: AirportInfo, needle: str) -> int | None:
        code = iata.lower()
        if code == needle:
            return 0
        if code.startswith(needle):
            return 1
        if normalize(info["city"]).startswith(needle):
            return 2
        if needle in normalize(info["name"]):
            return 3
        return None

    def country_of(self, iata: str) -> str:
        info = self._airports.get(iata.upper())
        return info["country"] if info else ""

    def _metro_place(self, code: str) -> Place:
        name, airports = METRO_AREAS[code]
        return Place(type="city", code=code, name=name, airports=list(airports), country=METRO_COUNTRIES[code])

    def _airport_place(self, iata: str) -> Place:
        info = self._airports[iata]
        return Place(type="airport", code=iata, name=info["city"], airports=[iata], country=info["country"])
