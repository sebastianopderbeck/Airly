from pathlib import Path
from typing import Annotated

import httpx
from fastapi import FastAPI, Query, Request
from fastapi.responses import JSONResponse

from airly_api.cache import DayCache
from airly_api.fx import FxService, FxUnavailableError
from airly_api.models import FxResponse, MonthResponse, Place
from airly_api.month import InvalidMonthError, MonthService, UnknownPlaceError
from airly_api.places import PlacesIndex
from airly_api.providers.base import ProviderBlockedError
from airly_api.providers.google_flights import GoogleFlightsProvider

DB_PATH = Path(__file__).resolve().parent.parent / ".data" / "airly.db"
FX_HTTP_TIMEOUT_SECONDS = 10

ERROR_STATUSES: dict[type[Exception], tuple[int, str]] = {
    UnknownPlaceError: (422, "UNKNOWN_PLACE"),
    InvalidMonthError: (422, "INVALID_MONTH"),
    ProviderBlockedError: (503, "PROVIDER_BLOCKED"),
    FxUnavailableError: (503, "FX_UNAVAILABLE"),
}


def build_month_service(places: PlacesIndex) -> MonthService:
    return MonthService(GoogleFlightsProvider(places), DayCache(DB_PATH), places)


def create_app(
    month_service: MonthService | None = None,
    places: PlacesIndex | None = None,
    fx: FxService | None = None,
) -> FastAPI:
    places_index = places or PlacesIndex()
    months = month_service or build_month_service(places_index)
    fx_service = fx or FxService(httpx.Client(timeout=FX_HTTP_TIMEOUT_SECONDS))
    app = FastAPI(title="Airly API")

    def register_error(error_type: type[Exception]) -> None:
        status_code, code = ERROR_STATUSES[error_type]

        async def handle(_: Request, error: Exception) -> JSONResponse:
            return JSONResponse(status_code=status_code, content={"code": code, "message": str(error)})

        app.add_exception_handler(error_type, handle)

    for error_type in ERROR_STATUSES:
        register_error(error_type)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/month")
    def month(origin: str, destination: str, month: str, refresh: bool = False) -> MonthResponse:
        return months.get_month(origin, destination, month, refresh)

    @app.get("/api/places")
    def search_places(q: Annotated[str, Query(min_length=1)]) -> list[Place]:
        return places_index.search(q)

    @app.get("/api/fx/usd-ars")
    def usd_ars() -> FxResponse:
        return fx_service.get()

    return app


app = create_app()
