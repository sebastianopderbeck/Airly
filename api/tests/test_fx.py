import datetime as dt

import httpx
import pytest

from airly_api.fx import FxService, FxUnavailableError

START = dt.datetime(2026, 11, 26, 12, 0, tzinfo=dt.UTC)

PAYLOADS = {
    "/v1/dolares/tarjeta": {
        "casa": "tarjeta",
        "venta": 1550.0,
        "fechaActualizacion": "2026-11-26T14:30:00.000Z",
    },
    "/v1/dolares/oficial": {
        "casa": "oficial",
        "venta": 1190.0,
        "fechaActualizacion": "2026-11-26T14:30:00.000Z",
    },
}


class Clock:
    def __init__(self) -> None:
        self.current = START

    def __call__(self) -> dt.datetime:
        return self.current


def make_service(handler: httpx.MockTransport, clock: Clock | None = None) -> FxService:
    return FxService(httpx.Client(transport=handler), now=clock or Clock())


def ok_transport(requests: list[str] | None = None) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        if requests is not None:
            requests.append(request.url.path)
        return httpx.Response(200, json=PAYLOADS[request.url.path])

    return httpx.MockTransport(handler)


def test_parses_venta_and_date() -> None:
    result = make_service(ok_transport()).get()

    assert result.tarjeta.rate == 1550.0
    assert result.oficial.rate == 1190.0
    assert result.tarjeta.updated_at == dt.datetime(2026, 11, 26, 14, 30, tzinfo=dt.UTC)


def test_caches_for_one_hour() -> None:
    requests: list[str] = []
    clock = Clock()
    service = make_service(ok_transport(requests), clock)

    service.get()
    assert sorted(requests) == ["/v1/dolares/oficial", "/v1/dolares/tarjeta"]

    clock.current = START + dt.timedelta(minutes=59)
    service.get()
    assert len(requests) == 2

    clock.current = START + dt.timedelta(hours=1, seconds=1)
    service.get()
    assert len(requests) == 4


def test_http_error_raises_unavailable() -> None:
    transport = httpx.MockTransport(lambda request: httpx.Response(500))

    with pytest.raises(FxUnavailableError):
        make_service(transport).get()


def test_transport_error_raises_unavailable() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("down", request=request)

    with pytest.raises(FxUnavailableError):
        make_service(httpx.MockTransport(handler)).get()


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"venta": "abc", "fechaActualizacion": "2026-11-26T14:30:00.000Z"},
        {"venta": 1550.0, "fechaActualizacion": "not-a-date"},
        {"venta": 1550.0},
    ],
)
def test_malformed_payload_raises_unavailable(payload: dict[str, object]) -> None:
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json=payload))

    with pytest.raises(FxUnavailableError):
        make_service(transport).get()


def test_failure_is_not_cached() -> None:
    calls = {"count": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["count"] += 1
        if calls["count"] <= 1:
            return httpx.Response(500)
        return httpx.Response(200, json=PAYLOADS[request.url.path])

    service = make_service(httpx.MockTransport(handler))

    with pytest.raises(FxUnavailableError):
        service.get()
    assert service.get().tarjeta.rate == 1550.0
