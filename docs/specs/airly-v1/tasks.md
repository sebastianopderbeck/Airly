# Airly v1: plan de implementación (tasks)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** construir Airly v1, una app local que muestra el precio mínimo por día de un mes de vuelos solo ida, con filtros de escalas y valija estimada, panel del día con link a Google Flights, Design System claro/oscuro y las 7 animaciones aprobadas.

**Architecture:** `api/` (FastAPI + `fli`) consulta Google Flights una vez por día del mes, guarda cada día en SQLite 6 h y devuelve los vuelos crudos normalizados. `web/` (React + TS + Vite) concentra la lógica de negocio en `src/domain/` (TS puro con specs), muestra con componentes del Design System en `src/design-system/` y anima con Motion. Los filtros se calculan en la pantalla y no generan consultas nuevas.

**Tech Stack:** Node 22 + npm, React 19, TypeScript estricto, Vite, TanStack Query 5, Motion (`motion/react`), CSS Modules + `clsx`, Vitest + Testing Library, Storybook (react-vite). Python 3.12 + uv, FastAPI, `flights>=0.11.1,<0.12` (`fli`), `airportsdata`, `httpx`, SQLite, pytest, ruff.

**Spec:** [`requirements.md`](./requirements.md) y [`design.md`](./design.md) (aprobados 2026-11-26). Quien ejecute lee los tres.

## Global Constraints

- **Git:** no hacer `git commit` salvo pedido explícito del usuario en ese momento. El último paso de cada tarea es **dejar los cambios en stage** (`git add`) con el mensaje de commit sugerido. Cuando el usuario pida commits: atómicos (uno por tarea), cada uno con build y tests en verde, sin `Co-Authored-By` ni menciones a Claude, sin cambiar autor ni committer.
- **Código:** sin comentarios (ni `//`, ni bloques, ni JSDoc). Nombres autoexplicativos.
- **React:**
  - componentes funcionales `const Name = ({ a, b = 'x' }: NameProps) => …`, con destructuring y defaults en la firma;
  - fragments `<>…</>`;
  - `interface` para props y tipos de retorno explícitos; `any` prohibido;
  - hooks propios (`useX.ts`) cuando la lógica pasa las 15 líneas;
  - `useMemo` y `useCallback` para cálculos caros y callbacks pasados a hijos complejos;
  - `key` nunca es un índice;
  - early returns para carga y error;
  - filtros y mapeos antes del `return`.
- **Capa de datos:** reglas, constantes, tablas y derivaciones de negocio viven en `web/src/domain/`, un archivo por concepto, TS puro (sin React, sin hooks, sin store) y con `*.spec.ts` al lado. Los componentes solo muestran.
- **Estilos:** CSS Modules + `clsx` con el patrón base + objeto de condicionales (`clsx(styles.base, { [styles.mod]: cond })`). Corchetes para clases kebab-case. Nunca `classnames` ni template literals para clases. Colores, tamaños, radios y tiempos solo vía tokens `var(--…)` de `tokens.css`.
- **Copy (R10.3):** interfaz en español con estos textos exactos:
  - Buscar: `Buscar`, `Buscando en todos los proveedores…`;
  - filtros y vistas: `Directo`, `Hasta 1 escala`, `🧳 Valija incluida (est.)`, `Calendario`, `Gráfico`;
  - vuelo: `⚖ Más justo`, `★ Más barato`, `⚡ Más rápido`, nombre accesible de la fila `<aerolíneas>, <precio>, abre Google Flights en otra pestaña`, `Valija incluida · est.`, `Sin valija · est.`, `Valija: sin dato · est.`, `Autotransferencia`;
  - estados: `No hay vuelos con estos filtros este día.`, `Probá con otro día o sacá un filtro.`, `No se pudo consultar`, `Elegí un destino para ver el mes`.
- **Plataforma:** macOS, escritorio de 1024 px o más (R10.2). Web en `:5173` con proxy `/api` → `http://127.0.0.1:8787`; API en `:8787`.
- **Datos:** 1 adulto, turista, solo ida, USD, `language="es-419"`, `country="AR"`, `MaxStops.ONE_STOP_OR_FEWER`. Caché por día de 6 h, cotización 1 h, 4 workers.
- **Movimiento:** todo lo animado respeta `prefers-reduced-motion` (R8.8). Ninguna animación bloquea un clic.
- **Comandos de verificación:**
  - un test de API: `uv --directory api run pytest <archivo> -v`;
  - un test de web: `npm --prefix web run test -- --run <archivo>`;
  - todo: `npm test` en la raíz.

## Review Focus

Casos que la spec implica pero ningún requisito prueba directamente. Cada uno tiene su test en la tarea indicada.

1. **Mes actual casi terminado:** cuando todos los días que quedan son pasados, no hay día más barato. No debe romperse: se muestra un aviso para elegir otro mes. → Task 10 (`cheapestDay` devuelve `null`) y Task 18 (`MonthView`).
2. **Vuelo sin precio en `fli`** (`price=None`): debe descartarse, no tomarse como 0, porque pasaría a ser "el más barato". → Task 4.
3. **URL vieja o editada a mano** (mes pasado, mes fuera de rango, `stops` desconocido, día fuera del mes): se normaliza a valores por defecto sin error. → Task 11.
4. **Cambiar de mes rápido mientras carga:** la respuesta lenta del mes anterior no puede pisar al mes nuevo. → Task 18.
5. **Sin destino, o destino igual al origen:** no se consulta la API; se muestra `Elegí un destino para ver el mes` o se deshabilita `Buscar`. → Tasks 15 y 18.

---

### Task 1: Esqueleto del repo y arranque con un comando

**Files:**
- Modify: `.gitignore` (reemplazo completo), `README.md`
- Create: `package.json` (raíz)
- Create: `api/pyproject.toml`, `api/airly_api/__init__.py`, `api/airly_api/main.py`, `api/tests/__init__.py`, `api/tests/test_health.py`
- Create: `web/` (plantilla Vite `react-ts`), `web/vite.config.ts`, `web/src/test/setup.ts`, `web/src/app/App.tsx`, `web/src/app/App.test.tsx`, `web/src/main.tsx`

**Interfaces:**
- Produces: `create_app() -> FastAPI` en `airly_api.main` (Task 7 le agrega dependencias) y `app = create_app()`. Scripts raíz `setup`, `dev`, `test`, `lint`.

- [ ] **Step 1: Reemplazar `.gitignore`** con entradas para Node (`node_modules/`, `dist/`, `storybook-static/`, `coverage/`), Python (`.venv/`, `__pycache__/`, `.pytest_cache/`, `.ruff_cache/`), `api/.data/`, `.superpowers/` y `.DS_Store`.
- [ ] **Step 2: Crear `api/pyproject.toml`** con:
  - `requires-python = ">=3.12"`;
  - dependencias `fastapi`, `uvicorn[standard]`, `flights>=0.11.1,<0.12`, `httpx`, `airportsdata`;
  - grupo `dev` con `pytest` y `ruff`;
  - `[tool.pytest.ini_options] addopts = "-m 'not live'"` y `markers = ["live: consulta real a Google Flights"]`.

  Correr `uv --directory api sync`.
- [ ] **Step 3: Test que falla**: en `api/tests/test_health.py`

```python
def test_health():
    client = TestClient(create_app())
    assert client.get("/api/health").json() == {"status": "ok"}
```

- [ ] **Step 4:** `uv --directory api run pytest tests/test_health.py -v` → FAIL (no existe `create_app`).
- [ ] **Step 5:** implementar `create_app()` con `GET /api/health`. Correr el test → PASS.
- [ ] **Step 6: Armar `web/`.**
  - Crear con `npm create vite@latest web -- --template react-ts` y borrar el boilerplate (`App.css`, `assets/`, contenido de `index.css`).
  - Instalar `@tanstack/react-query motion clsx` y, como dev, `vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`.
  - `tsconfig.app.json`: `strict`, `noUncheckedIndexedAccess: true`, `lib` con `ES2023`.
  - `vite.config.ts`: `server.port 5173`, proxy `/api` → `http://127.0.0.1:8787` y `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', globals: true }`.
  - `package.json` de web: script `"test": "vitest"`.
- [ ] **Step 7: Test que falla**: `App.test.tsx` → `render(<App />)` y `expect(screen.getByRole('heading', { name: /airly/i })).toBeInTheDocument()`. Correr → FAIL. Implementar un `App` mínimo con `<h1>Airly</h1>` en `src/app/App.tsx` (y que `main.tsx` lo importe desde ahí). Correr → PASS.
- [ ] **Step 8: `package.json` raíz** con dev dependency `concurrently` y scripts:
  - `setup`: `npm --prefix web install && uv --directory api sync`
  - `dev`: `concurrently -n api,web "uv --directory api run uvicorn airly_api.main:app --reload --port 8787" "npm --prefix web run dev"`
  - `test`: `npm --prefix web run test -- --run && uv --directory api run pytest`
  - `lint`: `npm --prefix web run lint && uv --directory api run ruff check .`
- [ ] **Step 9: Verificar.**
  - `npm install && npm test` → ambos lados en verde.
  - `npm run dev` y, en otra terminal, `curl -s localhost:5173/api/health` → `{"status":"ok"}`.
  - README: requisitos (Node 22+, Python 3.12+, uv) y comandos `npm run setup`, `npm run dev`, `npm test`.
- [ ] **Step 10: Stage** → `git add -A` (sin `.superpowers/` ni `.idea/`). Mensaje sugerido: `chore: scaffold web and api with single dev command`.

---

### Task 2: Modelos del contrato y lugares (API)

**Files:**
- Create: `api/airly_api/models.py`, `api/airly_api/places.py`, `api/tests/factories.py`
- Test: `api/tests/test_places.py`

**Interfaces:**
- Produces, en `models.py`. Todos heredan de `ApiModel(BaseModel)` con `ConfigDict(alias_generator=to_camel, populate_by_name=True)`:
  - `Airline(code: str, name: str)`
  - `Endpoint(airport: str, country: str, at: datetime)`
  - `Leg(airline: Airline, flight_number: str, from_: str = Field(alias="from"), to: str, depart_at: datetime, arrive_at: datetime)`
  - `Layover(airport: str, duration_minutes: int)`
  - `Flight(id: str, price: int, duration_minutes: int, stops: int, self_transfer: bool, departure: Endpoint, arrival: Endpoint, legs: list[Leg], layovers: list[Layover], booking_url: str)`
  - `DayStatus = Literal["ok", "empty", "error", "past"]`
  - `DayResult(date: date, status: DayStatus, fetched_at: datetime | None, flights: list[Flight], error: str | None = None)`
  - `Place(type: Literal["city", "airport"], code: str, name: str, airports: list[str], country: str)`
  - `MonthResponse(origin: Place, destination: Place, month: str, currency: Literal["USD"], stale: bool, days: list[DayResult])`
  - `FxRate(rate: float, updated_at: datetime)`
  - `FxResponse(tarjeta: FxRate, oficial: FxRate)`
- Produces, en `places.py`:
  - `METRO_AREAS: dict[str, tuple[str, list[str]]]` con, como mínimo:
    - `BUE` ("Buenos Aires", `EZE, AEP`), `SAO` ("São Paulo", `GRU, CGH, VCP`), `RIO` ("Río de Janeiro", `GIG, SDU`)
    - `NYC` ("Nueva York", `JFK, EWR, LGA`), `CHI` ("Chicago", `ORD, MDW`), `WAS` ("Washington", `IAD, DCA, BWI`)
    - `LON` ("Londres", `LHR, LGW, STN, LTN, LCY, SEN`), `PAR` ("París", `CDG, ORY, BVA`), `MIL` ("Milán", `MXP, LIN, BGY`), `ROM` ("Roma", `FCO, CIA`)
    - `MOW` ("Moscú", `SVO, DME, VKO`), `STO` ("Estocolmo", `ARN, BMA, NYO`), `TYO` ("Tokio", `HND, NRT`)
  - `class PlacesIndex(airports: Mapping[str, AirportInfo] | None = None)`. Con `None` carga `airportsdata.load("IATA")` filtrado a códigos presentes en `fli.models.Airport.__members__`. `AirportInfo` es un `TypedDict` con `name`, `city` y `country`. Métodos:
    - `resolve(code: str) -> Place | None` (sin distinguir mayúsculas)
    - `search(query: str, limit: int = 8) -> list[Place]`
    - `country_of(iata: str) -> str`
  - Un aeropuerto suelto es `Place(type="airport", code=iata, name=<city de airportsdata>, airports=[iata], country=…)`.

- [ ] **Step 1: Tests que fallan** en `test_places.py`:

```python
def test_resolve_metro_area(index):
    assert index.resolve("BUE") == Place(type="city", code="BUE", name="Buenos Aires", airports=["EZE", "AEP"], country="AR")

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
```

`index` es un fixture de módulo con `PlacesIndex()`. `make_flight` es un helper en `api/tests/factories.py` que arma un `Flight` válido; lo reusan las Tasks 4, 5 y 7.

- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar `models.py` y `places.py`.**
  - `search`: normaliza con `unicodedata` (NFKD, sin marcas, minúsculas).
  - Coincide por código (exacto o prefijo), por ciudad (prefijo) y por nombre de aeropuerto (contiene).
  - Orden: primero las ciudades de `METRO_AREAS`, después los aeropuertos.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(api): add contract models and places index`.

---

### Task 3: Caché por día en SQLite

**Files:**
- Create: `api/airly_api/cache.py`
- Test: `api/tests/test_cache.py`

**Interfaces:**
- Consumes: `DayResult` (Task 2).
- Produces:
  - `day_key(origins: Sequence[str], destinations: Sequence[str], day: date) -> str`. Ordena y pasa a mayúsculas: `"AEP,EZE|MAD|2027-03-06"`.
  - `class DayCache(path: Path, ttl: timedelta = timedelta(hours=6), now: Callable[[], datetime] = <utc now>)` con:
    - `get(key: str) -> DayResult | None`
    - `put(key: str, result: DayResult) -> None`, que lanza `ValueError` si `status` no es `ok` ni `empty`.

- [ ] **Step 1: Tests que fallan** (reloj falso inyectado y `tmp_path`):
  - `test_get_returns_fresh_result`: `put` y luego `get` devuelve un resultado igual.
  - `test_get_expires_after_ttl`: el reloj avanza 6 h + 1 s → `get` es `None`.
  - `test_put_overwrites`: el segundo `put` gana.
  - `test_day_key_is_order_insensitive`: `day_key(["EZE","AEP"],["MAD"],d) == day_key(["aep","eze"],["mad"],d)`.
  - `test_put_rejects_error_status`: `pytest.raises(ValueError)`.
  - `test_concurrent_puts_from_threads`: 8 `put` desde un `ThreadPoolExecutor` → los 8 se pueden leer.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - Tabla `day_results(key TEXT PRIMARY KEY, payload_json TEXT, fetched_at TEXT)`.
  - Se crea el directorio padre si no existe.
  - Una conexión `sqlite3` por operación (seguro entre hilos). El payload se guarda con `model_dump_json()`.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(api): add per-day sqlite cache with ttl`.

---

### Task 4: Proveedor Google Flights (`fli`)

**Files:**
- Create: `api/airly_api/providers/__init__.py`, `api/airly_api/providers/base.py`, `api/airly_api/providers/google_flights.py`
- Test: `api/tests/test_google_flights.py`

**Interfaces:**
- Consumes: `Flight`, `Airline`, `Endpoint`, `Leg`, `Layover` (Task 2); `PlacesIndex.country_of` (Task 2).
- Produces:
  - `base.py`:
    - `class FlightProvider(Protocol)` con `search_day(self, origins: Sequence[str], destinations: Sequence[str], day: date) -> list[Flight]`
    - `class ProviderBlockedError(Exception)`
    - `class ProviderDayError(Exception)`
  - `google_flights.py`:
    - `to_flight(result: FlightResult, day: date, booking_url: str, country_of: Callable[[str], str]) -> Flight | None`
    - `class GoogleFlightsProvider(places: PlacesIndex, client: SearchFlights | None = None)` que implementa `FlightProvider`.

- [ ] **Step 1: Tests que fallan.** Los fakes son instancias reales de `fli.models.FlightResult` y `FlightLeg` armadas con `Airline.LA`, `Airport.EZE`, etc. El cliente es un fake con `search(filters, **kw)` y `build_flight_booking_url(result, **kw)` que registra sus llamadas.
  - `test_maps_one_stop_itinerary`: LA 8064 EZE→GRU y LA 704 GRU→MAD, precio `519.6`, escala de 135 min en GRU.
    - `flight.id == "2027-03-06|LA8064|LA704"`, `flight.price == 520`, `flight.stops == 1`
    - `flight.layovers == [Layover(airport="GRU", duration_minutes=135)]`
    - `flight.departure.country == "AR"`, `flight.arrival.country == "ES"`
    - `flight.legs[0].airline == Airline(code="LA", name=Airline.LA.value)`
  - `test_drops_price_unknown`: con `price=None`, `to_flight(...) is None` (Review Focus 2).
  - `test_drops_two_stops`: con `stops=2` → `None`.
  - `test_airline_code_strips_enum_prefix`: un tramo con `Airline._0B` → `code == "0B"`.
  - `test_search_day_builds_filters_and_sorts`:
    - `filters.stops == MaxStops.ONE_STOP_OR_FEWER` y `filters.seat_type == SeatType.ECONOMY`;
    - aeropuertos de salida `{Airport.EZE, Airport.AEP}`;
    - kwargs `currency="USD"`, `language="es-419"`, `country="AR"`;
    - precios del resultado en orden ascendente.
  - `test_search_day_none_returns_empty`: si `search` devuelve `None` → `[]`.
  - `test_rejected_raises_blocked`: `SearchRejectedError(13)` → `ProviderBlockedError`.
  - `test_bot_check_message_raises_blocked`: `SearchParseError('Google served its "Verifying..." bot check …')` → `ProviderBlockedError`.
  - `test_timeout_raises_day_error`: `SearchTimeoutError("t")` → `ProviderDayError`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - **Código de aerolínea:** `airline.name.lstrip("_")`; nombre: `airline.value`.
  - **Salida y llegada:** la salida es el primer tramo y la llegada el último.
  - **`booking_url`:** `client.build_flight_booking_url(result, currency="USD", language="es-419", country="AR")`.
  - **Clasificación de errores:**
    - `SearchRejectedError` → bloqueado;
    - un `SearchClientError` cuyo texto contenga `Verifying`, `throttled` o `unsupported` → bloqueado;
    - cualquier otro `SearchClientError` → `ProviderDayError(str(exc))`.
  - **Log:** si un día trae 40 resultados o más y ningún directo, `logger.warning` con la fecha (design §5).
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(api): add google flights provider via fli`.

---

### Task 5: Servicio del mes

**Files:**
- Create: `api/airly_api/month.py`
- Test: `api/tests/test_month.py`

**Interfaces:**
- Consumes: `FlightProvider`, `ProviderBlockedError`, `ProviderDayError` (Task 4); `DayCache`, `day_key` (Task 3); `PlacesIndex` (Task 2); `MonthResponse`, `DayResult` (Task 2).
- Produces:
  - `class InvalidMonthError(ValueError)` y `class UnknownPlaceError(ValueError)`.
  - `parse_month(month: str, today: date) -> tuple[int, int]`. Acepta `YYYY-MM` dentro de [mes actual, +11] (R1.4).
  - `month_days(year: int, month: int) -> list[date]`.
  - `class MonthService(provider: FlightProvider, cache: DayCache, places: PlacesIndex, workers: int = 4, today: Callable[[], date] = date.today, now: Callable[[], datetime] = <utc now>)`.
  - `MonthService.get_month(origin: str, destination: str, month: str, refresh: bool = False) -> MonthResponse`.

- [ ] **Step 1: Tests que fallan.** Usan un `FakeProvider` con un dict `fecha → list[Flight] | Exception` y contador de llamadas, un `DayCache` en `tmp_path` y `today = 2026-11-26`.
  - `test_parse_month_bounds`: aceptan `"2026-11"` y `"2027-10"`; lanzan `InvalidMonthError` `"2027-11"`, `"2026-10"`, `"2026-13"` y `"abc"`.
  - `test_past_days_not_fetched`: en `"2026-11"`, los días 1 a 25 son `past` y el proveedor se llama 5 veces (del 26 al 30) (R1.5).
  - `test_ok_and_empty_statuses`: día con vuelos → `ok`; día sin vuelos → `empty`.
  - `test_uses_cache_within_ttl`: la segunda llamada hace 0 consultas al proveedor (R9.2).
  - `test_refresh_bypasses_cache`: con `refresh=True` vuelve a consultar todos los días no pasados.
  - `test_day_error_isolated_and_not_cached`: un día con `ProviderDayError("timeout")` queda `status="error", error="timeout"` y el resto `ok`. La segunda llamada consulta solo ese día (R2.6).
  - `test_all_blocked_without_cache_raises`: todos los días con `ProviderBlockedError` → `pytest.raises(ProviderBlockedError)`.
  - `test_all_blocked_with_cache_returns_stale`: con algunos días ya en caché y el resto bloqueado → `stale is True`, los bloqueados con `status="error", error="blocked"` y los de caché `ok` (R9.1).
  - `test_unknown_place_raises`: origen `"ZZZ"` → `UnknownPlaceError`.
  - `test_resolves_city_airports`: con origen `"BUE"`, el proveedor recibe `["EZE","AEP"]`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - Las consultas faltantes corren en `ThreadPoolExecutor(max_workers=workers)`. Los días se devuelven ordenados por fecha.
  - Solo se guardan en caché los días `ok` y `empty`.
  - **Bloqueo:** si todos los días consultados quedaron bloqueados y hay al menos uno `ok` o `empty` (de caché) → `stale=True`. Si no hay ninguno → `ProviderBlockedError`.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(api): add month service with cache, past days and blocking`.

---

### Task 6: Cotización del dólar

**Files:**
- Create: `api/airly_api/fx.py`
- Test: `api/tests/test_fx.py`

**Interfaces:**
- Consumes: `FxResponse`, `FxRate` (Task 2).
- Produces:
  - `DOLARAPI_BASE = "https://dolarapi.com/v1/dolares"`
  - `class FxUnavailableError(Exception)`
  - `class FxService(client: httpx.Client, ttl: timedelta = timedelta(hours=1), now: Callable[[], datetime] = <utc now>)` con `get() -> FxResponse`.

- [ ] **Step 1: Tests que fallan** con `httpx.MockTransport`. Respuestas `{"casa":"tarjeta","venta":1550.0,"fechaActualizacion":"2026-11-26T14:30:00.000Z"}` y `{"casa":"oficial","venta":1190.0,…}`.
  - `test_parses_venta_and_date`: `get().tarjeta.rate == 1550.0` y `get().oficial.rate == 1190.0`.
  - `test_caches_for_one_hour`: 2 requests en la primera llamada, 0 dentro de la hora y 2 después de 1 h + 1 s.
  - `test_http_error_raises_unavailable`: un 500 → `FxUnavailableError`.
  - `test_malformed_payload_raises_unavailable`: `{}` → `FxUnavailableError`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** implementar. Pide `/tarjeta` y `/oficial` y los guarda juntos en memoria.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(api): add usd-ars fx service (tarjeta and oficial)`.

---

### Task 7: Rutas HTTP y prueba real

**Files:**
- Modify: `api/airly_api/main.py`
- Test: `api/tests/test_api.py`, `api/tests/test_live.py`

**Interfaces:**
- Consumes: `MonthService`, `InvalidMonthError`, `UnknownPlaceError` (Task 5); `ProviderBlockedError` (Task 4); `PlacesIndex` (Task 2); `FxService`, `FxUnavailableError` (Task 6).
- Produces: `create_app(month_service: MonthService | None = None, places: PlacesIndex | None = None, fx: FxService | None = None) -> FastAPI`. Con `None` arma las dependencias reales:
  - `PlacesIndex()`;
  - `DayCache(<api>/.data/airly.db)`;
  - `GoogleFlightsProvider`;
  - `httpx.Client(timeout=10)`.

  Rutas:
  - `GET /api/health`
  - `GET /api/month?origin&destination&month&refresh=false` → `MonthResponse`
  - `GET /api/places?q` (mínimo 1 carácter) → `list[Place]`
  - `GET /api/fx/usd-ars` → `FxResponse`

  Errores, con cuerpo `{"code": …, "message": …}`:
  - `UnknownPlaceError` → 422 `UNKNOWN_PLACE`
  - `InvalidMonthError` → 422 `INVALID_MONTH`
  - `ProviderBlockedError` → 503 `PROVIDER_BLOCKED`
  - `FxUnavailableError` → 503 `FX_UNAVAILABLE`

- [ ] **Step 1: Tests que fallan** (`TestClient(create_app(fakes…))`):
  - `test_month_ok_camel_case`: el JSON trae `days[0]["fetchedAt"]`, `origin["airports"] == ["EZE","AEP"]` y `stale is False`.
  - `test_month_unknown_place_422`, `test_month_invalid_month_422`, `test_month_blocked_503`: código HTTP y `code` esperados.
  - `test_places_search`: `GET /api/places?q=bue` → el primero es `"BUE"`.
  - `test_fx_ok` y `test_fx_unavailable_503`.
  - `test_live.py` con `@pytest.mark.live`, test `test_live_single_day_search`: `GoogleFlightsProvider(PlacesIndex()).search_day(["EZE","AEP"], ["MAD"], date.today() + timedelta(days=90))` → al menos un vuelo, y todos con `booking_url.startswith("https://www.google.com/travel/flights/booking?tfs=")`.
- [ ] **Step 2:** correr `uv --directory api run pytest tests/test_api.py -v` → FAIL.
- [ ] **Step 3:** implementar las rutas como funciones `def` sincrónicas (FastAPI las corre en su pool de hilos).
- [ ] **Step 4:** correr → PASS. Correr `uv --directory api run pytest -m live -v` → PASS (consulta real; si Google bloquea, anotarlo y reintentar más tarde).
- [ ] **Step 5: Verificar a mano.** Con `npm run dev`, `curl -s 'localhost:5173/api/month?origin=BUE&destination=MAD&month=<mes siguiente>'` devuelve días con vuelos. Una segunda llamada responde al instante (caché).
- [ ] **Step 6: Stage.** Mensaje: `feat(api): expose month, places and fx endpoints`.

---

### Task 8: Contrato y cliente HTTP (web)

**Files:**
- Create: `web/src/api/types.ts`, `web/src/api/client.ts`, `web/src/test/fixtures.ts`
- Test: `web/src/api/client.test.ts`

**Interfaces:**
- Produces, en `types.ts`, en espejo del JSON de Task 7:
  - `Airline`, `Endpoint`, `Leg` (`from`, `to`, `departAt`, `arriveAt`), `Layover`, `Flight`
  - `DayStatus`, `DayResult`
  - `Place`, `MonthResponse`
  - `FxRate`, `FxResponse`
  - `ApiErrorCode = 'UNKNOWN_PLACE' | 'INVALID_MONTH' | 'PROVIDER_BLOCKED' | 'FX_UNAVAILABLE' | 'NETWORK' | 'UNKNOWN'`
- Produces, en `client.ts`:
  - `class ApiError extends Error { code: ApiErrorCode; status: number }`
  - `fetchMonth(params: { origin: string; destination: string; month: string; refresh?: boolean }, signal?: AbortSignal): Promise<MonthResponse>`
  - `fetchPlaces(query: string, signal?: AbortSignal): Promise<Place[]>`
  - `fetchFx(signal?: AbortSignal): Promise<FxResponse>`
- Produces, en `fixtures.ts`: `makeFlight(overrides?: Partial<Flight>): Flight`, `makeDay(overrides?: Partial<DayResult>): DayResult`, `makeMonth(overrides?: Partial<MonthResponse>): MonthResponse`, `makeFx(): FxResponse` (tarjeta 1550, oficial 1190). Los usan todas las tareas de web siguientes.

- [ ] **Step 1: Tests que fallan** (`vi.stubGlobal('fetch', …)`):
  - `fetchMonth` arma `/api/month?origin=BUE&destination=MAD&month=2027-03` sin `refresh` y agrega `&refresh=true` cuando corresponde.
  - Un 503 con `{"code":"PROVIDER_BLOCKED"}` rechaza con `ApiError` de `code` `'PROVIDER_BLOCKED'` y `status` 503.
  - Un `fetch` que lanza `TypeError` rechaza con `code` `'NETWORK'`.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(web): add api contract types and http client`.

---

### Task 9: Dominio: escalas, tipo de vuelo, valija y filtros

**Files** (en `web/src/domain/`, cada uno con su `.spec.ts`):
- Create: `stopsFilter.ts`, `routeScope.ts`, `baggagePolicy.ts`, `baggageEstimate.ts`, `flightFilters.ts`

**Interfaces:**
- Consumes: `Flight` (Task 8).
- Produces:
  - `stopsFilter.ts`:
    - `type StopsFilter = 'direct' | 'upToOne'`
    - `DEFAULT_STOPS_FILTER: StopsFilter = 'upToOne'`
    - `isStopsFilter(value: string): value is StopsFilter`
    - `matchesStops(flight: Pick<Flight, 'stops'>, filter: StopsFilter): boolean`
  - `routeScope.ts`:
    - `type RouteScope = 'domestic' | 'regional' | 'intercontinental'`
    - `SOUTH_AMERICA_COUNTRIES: ReadonlySet<string>` = `AR BO BR CL CO EC FK GF GY PE PY SR UY VE`
    - `routeScope(originCountry: string, destinationCountry: string): RouteScope`
    - `isArgentineDomestic(flight: Pick<Flight, 'departure' | 'arrival'>): boolean`
  - `baggagePolicy.ts`:
    - `type BaggageStatus = 'included' | 'notIncluded' | 'unknown'`
    - `interface BaggagePolicy { byScope: Partial<Record<RouteScope, Exclude<BaggageStatus, 'unknown'>>>; source: string; checkedAt: string }`
    - `BAGGAGE_POLICIES: ReadonlyMap<string, BaggagePolicy>`
    - `policyStatus(airlineCode: string, scope: RouteScope, policies?: ReadonlyMap<string, BaggagePolicy>): BaggageStatus`
  - `baggageEstimate.ts`: `estimateBaggage(flight: Flight, policies?: ReadonlyMap<string, BaggagePolicy>): BaggageStatus`
  - `flightFilters.ts`:
    - `interface FlightFilters { stops: StopsFilter; bagIncluded: boolean }`
    - `DEFAULT_FILTERS: FlightFilters = { stops: 'upToOne', bagIncluded: false }`
    - `matchesFilters(flight: Flight, filters: FlightFilters): boolean`

- [ ] **Step 1: Tests que fallan.**

```ts
expect(matchesStops({ stops: 1 }, 'direct')).toBe(false)
expect(matchesStops({ stops: 0 }, 'upToOne') && matchesStops({ stops: 1 }, 'upToOne')).toBe(true)
expect(isStopsFilter('x')).toBe(false)
expect(routeScope('AR', 'AR')).toBe('domestic')
expect(routeScope('AR', 'CL')).toBe('regional')
expect(routeScope('AR', 'ES')).toBe('intercontinental')
expect(routeScope('US', 'ES')).toBe('intercontinental')
expect(policyStatus('FO', 'domestic')).toBe('notIncluded')
expect(policyStatus('JA', 'regional')).toBe('notIncluded')
expect(policyStatus('ZZ', 'domestic')).toBe('unknown')
expect([...BAGGAGE_POLICIES.values()].every(p => p.source.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(p.checkedAt))).toBe(true)
const testPolicies = new Map([['XX', inc], ['YY', notInc]])
expect(estimateBaggage(flightWithLegs(['XX', 'YY']), testPolicies)).toBe('notIncluded')
expect(estimateBaggage(flightWithLegs(['XX', 'ZZ']), testPolicies)).toBe('unknown')
expect(estimateBaggage(flightWithLegs(['XX']), testPolicies)).toBe('included')
expect(matchesFilters(unknownBagFlight, { stops: 'upToOne', bagIncluded: true })).toBe(false)
```

`inc` y `notInc` son `BaggagePolicy` de prueba que cubren los tres tipos de vuelo. `flightWithLegs` usa `makeFlight`. También se prueba `isArgentineDomestic`: AEP→MDZ `true` y EZE→SCL `false`.

- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Investigar y cargar `BAGGAGE_POLICIES`.** Para cada aerolínea:
  - Códigos: AR, LA (también JJ, LP, XL y 4C de LATAM), FO, JA, H2, G3, AD, AV, CM, IB, UX, AF, KL, LH, AZ, TK, EK, QR, ET, AA, UA, DL, AM, BA.
  - Abrir su página oficial de tarifas o equipaje y registrar si **la tarifa turista más barata** incluye al menos una valija facturada, por cada tipo de vuelo que opera desde o hacia Argentina.
  - Guardar `source` (URL) y `checkedAt` (fecha del día).
  - Lo que no se pueda confirmar no se carga (queda `unknown`, R5.3).
- [ ] **Step 4: Implementar el resto.** `estimateBaggage` usa el tipo de vuelo del itinerario (`departure.country` y `arrival.country`) y combina los tramos así (R5.4):
  - si algún tramo es `notIncluded`, el vuelo es `notIncluded`;
  - si no, y algún tramo es `unknown`, el vuelo es `unknown`;
  - si no, `included`.
- [ ] **Step 5:** correr → PASS.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): add stops, route scope and baggage estimate domain`.

---

### Task 10: Dominio: moneda, niveles de precio y resumen del mes

**Files** (en `web/src/domain/` con spec): `currency.ts`, `priceLevel.ts`, `monthPrices.ts`

**Interfaces:**
- Consumes: `Flight`, `DayResult` (Task 8); `FlightFilters`, `matchesFilters` (Task 9); `isArgentineDomestic` (Task 9).
- Produces:
  - `currency.ts`:
    - `type CurrencyCode = 'USD' | 'ARS'`
    - `isCurrencyCode(v: string): v is CurrencyCode`
    - `interface FxRates { tarjeta: number; oficial: number }`
    - `priceIn(flight: Flight, currency: CurrencyCode, rates: FxRates | null): number`
    - `formatPrice(amount: number, currency: CurrencyCode): string`
  - `priceLevel.ts`:
    - `type PriceLevel = 'low' | 'mid' | 'high'`
    - `interface LevelThresholds { low: number; mid: number }`
    - `levelThresholds(prices: readonly number[]): LevelThresholds | null`
    - `priceLevel(price: number, thresholds: LevelThresholds): PriceLevel`
    - `barHeightPercent(price: number | null, min: number, max: number): number`
  - `monthPrices.ts`:
    - `type DayState = 'ok' | 'none' | 'error' | 'past'`
    - `interface DaySummary { date: string; state: DayState; minPrice: number | null; flights: Flight[] }`
    - `summarizeMonth(days: readonly DayResult[], filters: FlightFilters, toPrice: (flight: Flight) => number): DaySummary[]`
    - `cheapestDay(summaries: readonly DaySummary[]): DaySummary | null`
    - `oldestFetchedAt(days: readonly DayResult[]): string | null`

- [ ] **Step 1: Tests que fallan.**

```ts
expect(formatPrice(612, 'USD')).toBe('US$ 612')
expect(formatPrice(1052, 'USD')).toBe('US$ 1.052')
expect(formatPrice(948600, 'ARS')).toBe('$ 948.600')
expect(priceIn(makeFlight({ price: 520 }), 'ARS', { tarjeta: 1550, oficial: 1190 })).toBe(806000)
expect(priceIn(domesticFlight100, 'ARS', { tarjeta: 1550, oficial: 1190 })).toBe(119000)
expect(priceIn(makeFlight({ price: 520 }), 'ARS', null)).toBe(520)
const t = levelThresholds([500, 600, 700])!
expect([500, 600, 700].map(p => priceLevel(p, t))).toEqual(['low', 'mid', 'high'])
expect(priceLevel(500, levelThresholds([500])!)).toBe('low')
expect([500, 500, 500].map(p => priceLevel(p, levelThresholds([500, 500, 500])!))).toEqual(['low', 'low', 'low'])
expect(levelThresholds([])).toBeNull()
expect(barHeightPercent(null, 500, 700)).toBe(4)
expect(barHeightPercent(500, 500, 700)).toBe(15)
expect(barHeightPercent(700, 500, 700)).toBe(100)
expect(barHeightPercent(600, 600, 600)).toBe(100)
```

Casos de `summarizeMonth`:
  - Un día `ok` donde ningún vuelo pasa el filtro da `state 'none'` y `minPrice null`. Uno `empty` da `'none'`, uno `error` da `'error'` y uno `past` da `'past'`.
  - `minPrice` es el `toPrice` del más barato filtrado, y `flights` queda ordenado de menor a mayor.

Casos de `cheapestDay`: ante empate elige la fecha más temprana. Con todos los días `past` devuelve `null` (Review Focus 1).

- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - `formatPrice` usa `new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0, useGrouping: 'always' })` con prefijo `US$ ` o `$ `.
  - `priceIn` en ARS hace `Math.round(price × (isArgentineDomestic ? oficial : tarjeta))`.
  - Terciles: `low = s[ceil(n/3) − 1]` y `mid = s[ceil(2n/3) − 1]`, sobre los precios ordenados.
  - `barHeightPercent` = `15 + 85 × (price − min) / (max − min)`.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(web): add currency, price level and month summary domain`.

---

### Task 11: Dominio: textos, meses, antigüedad de precios y estado de búsqueda

**Files** (en `web/src/domain/` con spec): `flightText.ts`, `monthRange.ts`, `freshness.ts`, `searchState.ts`

**Interfaces:**
- Consumes: `Flight` (Task 8); `StopsFilter`, `FlightFilters`, `DEFAULT_FILTERS` (Task 9); `CurrencyCode` (Task 10).
- Produces:
  - `flightText.ts`:
    - `formatTime(at: string): string`
    - `dayOffset(departAt: string, arriveAt: string): number`
    - `formatSchedule(flight: Flight): string`
    - `formatDuration(minutes: number): string`
    - `formatStops(flight: Flight): string`
    - `airlinesLabel(flight: Flight): string`
    - `formatDayTitle(date: string): string`
    - `dayAriaLabel(date: string, price: string | null, isCheapest: boolean, state: 'ok' | 'none' | 'error' | 'past'): string`
  - `monthRange.ts`:
    - `currentMonth(today: Date): string`
    - `allowedMonths(today: Date): string[]`
    - `isAllowedMonth(month: string, today: Date): boolean`
    - `shiftMonth(month: string, delta: number): string`
    - `monthLabel(month: string): string`
    - `interface GridCell { date: string; column: number; row: number }`
    - `monthGrid(month: string): GridCell[]`
  - `freshness.ts`: `formatFreshness(fetchedAt: string | null, now: Date): string | null`
  - `searchState.ts`:
    - `type ViewMode = 'calendar' | 'chart'`
    - `interface SearchState { from: string; to: string | null; month: string; filters: FlightFilters; view: ViewMode; currency: CurrencyCode; day: string | null }`
    - `DEFAULT_ORIGIN = 'BUE'`
    - `parseSearchState(query: string, today: Date): SearchState`
    - `serializeSearchState(state: SearchState): string`. Claves: `from`, `to`, `month`, `stops`, `bag` (`0`/`1`), `view`, `cur`, `day`; omite `to` y `day` cuando son `null`.

- [ ] **Step 1: Tests que fallan.**

```ts
expect(formatSchedule(latamFlight)).toBe('06:10 → 06:30 +1')
expect(formatSchedule(sameDayFlight)).toBe('09:00 → 11:15')
expect(dayOffset('2027-03-06T23:55:00', '2027-03-08T01:00:00')).toBe(2)
expect([1160, 735, 720, 45].map(formatDuration)).toEqual(['19h 20m', '12h 15m', '12h', '45m'])
expect(formatStops(directFlight)).toBe('Directo')
expect(formatStops(latamFlight)).toBe('1 escala · GRU')
expect(airlinesLabel(mixedFlight)).toBe('Aerolíneas Argentinas + Iberia')
expect(formatDayTitle('2027-03-06')).toBe('Sábado 6 de marzo')
expect(dayAriaLabel('2027-03-06', 'US$ 520', true, 'ok')).toBe('Sábado 6 de marzo, US$ 520, el más barato')
expect(dayAriaLabel('2027-03-07', null, false, 'none')).toBe('Domingo 7 de marzo, sin vuelos con estos filtros')
expect(dayAriaLabel('2027-03-08', null, false, 'error')).toBe('Lunes 8 de marzo, no se pudo consultar')
const today = new Date(2026, 10, 26)
expect(allowedMonths(today)).toHaveLength(12)
expect(allowedMonths(today)[0]).toBe('2026-11')
expect(allowedMonths(today)[11]).toBe('2027-10')
expect(shiftMonth('2026-12', 1)).toBe('2027-01')
expect(shiftMonth('2027-01', -1)).toBe('2026-12')
expect(monthLabel('2027-03')).toBe('Marzo 2027')
expect(monthGrid('2027-03')[0]).toEqual({ date: '2027-03-01', column: 0, row: 0 })
expect(monthGrid('2027-03')[30]).toEqual({ date: '2027-03-31', column: 2, row: 4 })
expect(monthGrid('2027-04')[0].column).toBe(3)
const now = new Date('2026-11-26T18:00:00Z')
expect(formatFreshness('2026-11-26T17:59:40Z', now)).toBe('Precios recién actualizados')
expect(formatFreshness('2026-11-26T17:35:00Z', now)).toBe('Precios de hace 25 min')
expect(formatFreshness('2026-11-26T15:10:00Z', now)).toBe('Precios de hace 2 h')
expect(parseSearchState('', today)).toEqual({ from: 'BUE', to: null, month: '2026-11', filters: DEFAULT_FILTERS, view: 'calendar', currency: 'USD', day: null })
expect(parseSearchState(serializeSearchState(sample), today)).toEqual(sample)
expect(parseSearchState('month=2020-01', today).month).toBe('2026-11')
expect(parseSearchState('month=2027-11', today).month).toBe('2026-11')
expect(parseSearchState('stops=x', today).filters.stops).toBe('upToOne')
expect(parseSearchState('month=2027-03&day=2027-04-02', today).day).toBeNull()
expect(parseSearchState('bag=1', today).filters.bagIncluded).toBe(true)
```

Las últimas cinco aserciones cubren la Review Focus 3.

- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - `dayOffset` compara las partes `YYYY-MM-DD` con `Date.UTC` (sin zona horaria).
  - Los nombres de días y meses en español salen de tablas constantes del módulo, no de `Intl`, para que no dependan del entorno.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(web): add text, month range, freshness and search state domain`.

---

### Task 12: Design System: tokens, tema y Storybook

**Files:**
- Create: `web/src/design-system/tokens.css`, `web/src/design-system/global.css`
- Create: `web/src/design-system/theme/theme.ts` y su spec `theme.spec.ts`
- Create: `web/src/app/useTheme.ts`
- Create: `web/src/design-system/ThemeToggle/ThemeToggle.tsx`, `.module.css`, `.stories.tsx`, `.test.tsx`
- Create: `web/.storybook/main.ts`, `web/.storybook/preview.tsx`
- Create: `web/scripts/contrast.mjs`
- Modify: `web/index.html` (`lang="es"`, `<title>Airly</title>`, preconnect y link de Google Fonts a Plus Jakarta Sans 400;500;600;700;800), `web/src/main.tsx` (importa `tokens.css` y `global.css`)

**Interfaces:**
- Produces:
  - `type Theme = 'light' | 'dark'`
  - `THEME_STORAGE_KEY = 'airly.theme'`
  - `resolveInitialTheme(stored: string | null, prefersDark: boolean): Theme`
  - `useTheme(): { theme: Theme; toggleTheme: (origin?: { x: number; y: number }) => void }`. Aplica `document.documentElement.dataset.theme` y guarda en `localStorage` dentro de `try/catch`.
  - `ThemeToggleProps { theme: Theme; onToggle: (origin: { x: number; y: number }) => void }`.
  - Tokens semánticos exactos de design §7: `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-primary`, `--color-on-primary`, `--color-price-{low,mid,high}` con `-bg` y `-bar`, `--shadow-card`, `--ring-selected`.
  - Más tokens: `--space-1…8` (4 px), `--radius-sm|md|lg|pill` (6/10/14/999), escala tipográfica 11/12/14/16/20/24/32, `--motion-fast|base|slow|morph` (150/250/400/600 ms), `--ease-standard: cubic-bezier(.2,.8,.2,1)`.

- [ ] **Step 1: Tests que fallan.**
  - `resolveInitialTheme('dark', false) === 'dark'`, `resolveInitialTheme(null, true) === 'dark'` y `resolveInitialTheme('bogus', false) === 'light'`.
  - `ThemeToggle`: con `theme 'light'` el botón tiene `aria-label` "Cambiar a modo oscuro". Al hacer clic llama a `onToggle` con un objeto `{ x, y }` numérico.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - `tokens.css` define los valores de `[data-theme="light"]` (Cielo) y `[data-theme="dark"]` (Pista nocturna).
  - `global.css` incluye:
    - `body` con `--color-bg` y la fuente;
    - `::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal }`;
    - `::view-transition-new(root)` animando `clip-path: circle(0 → 150vmax at var(--vt-x) var(--vt-y))` en 650 ms (R8.7);
    - `@media (prefers-reduced-motion: reduce)` que anula animaciones y transiciones.
  - `toggleTheme` fija `--vt-x` y `--vt-y` en `documentElement` y llama a `document.startViewTransition` si existe y no hay movimiento reducido. Si no, cambia directo (la transición CSS de colores dura 300 ms).
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Storybook.**
  - `npx storybook@latest init --type react_vite --yes` dentro de `web/`, y borrar `src/stories/`.
  - `preview.tsx` importa tokens y global, y suma un toolbar global `theme` (light/dark) con un decorator que fija `data-theme` en `document.documentElement`.
  - `npm --prefix web run build-storybook` → sin errores.
- [ ] **Step 6: Contraste (R10.4).**
  - `web/scripts/contrast.mjs` lee `tokens.css`. Para cada tema verifica un contraste de 4.5:1 o más en estos pares:
    - `text` y `text-muted` sobre `bg` y `surface`;
    - `price-low|mid|high` sobre su `-bg`;
    - `on-primary` sobre `primary`.
  - Agregar el script `"contrast": "node scripts/contrast.mjs"`. Correr `npm --prefix web run contrast` → todo OK. Si algún par falla, ajustar el token (oscurecer o aclarar lo mínimo) y volver a correr.
- [ ] **Step 7: Stage.** Mensaje: `feat(web): add design tokens, theme switching and storybook`.

---

### Task 13: Design System: componentes base

**Files** (cada uno con `<Name>.tsx`, `.module.css`, `.stories.tsx`; los marcados con * llevan `.test.tsx`), en `web/src/design-system/`:
- Create: `Button/`*, `SegmentedControl/`*, `ToggleChip/`*, `Badge/`, `Card/`, `Field/`, `Combobox/`*, `EmptyState/`, `index.ts`

**Interfaces:**
- Produces:
  - `ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'ghost' | 'icon'; size?: 'sm' | 'md' }`. Por defecto `primary`, `md` y `type="button"`.
  - `SegmentedControlProps<T extends string> { options: ReadonlyArray<{ value: T; label: string; disabled?: boolean; title?: string }>; value: T; onChange: (value: T) => void; ariaLabel: string; size?: 'sm' | 'md' }`:
    - `role="radiogroup"`, opciones `role="radio"` con `aria-checked`;
    - las flechas mueven la selección;
    - indicador que se desliza con `motion.span` y `layoutId` único por instancia (`useId`).
  - `ToggleChipProps { checked: boolean; onClick: () => void; role: 'radio' | 'switch'; children: ReactNode }`, con `aria-checked`.
  - `BadgeProps { tone: 'positive' | 'negative' | 'neutral' | 'warning'; children: ReactNode }`.
  - `CardProps extends HTMLAttributes<HTMLDivElement> { padding?: 'sm' | 'md' }`.
  - `FieldProps { label: string; children: ReactNode }`.
  - `ComboboxProps<T> { label: string; items: readonly T[]; getKey: (item: T) => string; getLabel: (item: T) => string; inputValue: string; onInputChange: (value: string) => void; onSelect: (item: T) => void; isLoading?: boolean; placeholder?: string }`. Sigue el patrón ARIA combobox: `role="combobox"`, `listbox` y `aria-activedescendant`; ArrowUp/ArrowDown, Enter y Escape.
  - `EmptyStateProps { icon?: ReactNode; title: string; description?: string; action?: ReactNode }`.

- [ ] **Step 1: Tests que fallan.**
  - `Button` sin props tiene `type="button"`.
  - `SegmentedControl` con valor `calendar`: ArrowRight → `onChange('chart')`. La opción activa tiene `aria-checked="true"`. Una opción `disabled` no se puede elegir.
  - `ToggleChip` con `role="switch"` refleja `aria-checked` y al hacer clic llama a `onClick`.
  - `Combobox` con ítems Madrid y Málaga: ArrowDown ×2 + Enter → `onSelect(Málaga)`; Escape cierra el listbox.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar con tokens, CSS Modules y `clsx`. **Step 4:** correr → PASS.
- [ ] **Step 5:** una story por componente con sus variantes. Revisarlas en los dos temas con `npm --prefix web run storybook`.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): add base design system components`.

---

### Task 14: Design System: piezas animadas

**Files:**
- Create: `web/src/design-system/AnimatedPrice/`, `Skeleton/`, `PlaneLoader/` (cada uno con `.tsx`, `.module.css`, `.stories.tsx` y `.test.tsx`)
- Modify: `web/src/test/setup.ts` (agrega `MotionGlobalConfig.skipAnimations = true` y `@testing-library/jest-dom`), `web/src/design-system/index.ts`

**Interfaces:**
- Produces:
  - `AnimatedPriceProps { value: number | null; format: (n: number) => string; fromRatio?: number; className?: string }`.
    - `fromRatio` vale 1 por defecto.
    - Al montarse cuenta desde `value × fromRatio` hasta `value`. Si cambia, cuenta desde lo que muestra hasta el valor nuevo.
    - Usa `animate()` de Motion con `duration: 0.55` y `ease: [0.2, 0.8, 0.2, 1]`.
    - `null` muestra `—`. Con `useReducedMotion()` pone el valor directo.
    - Usa números tabulares (R8.2, R8.6).
  - `SkeletonProps { className?: string }`, con shimmer CSS (R8.1).
  - `PlaneLoaderProps { label?: string }`.
    - Por defecto, `label` es `Buscando en todos los proveedores…`; el componente tiene `role="status"`.
    - Dibuja la ruta SVG `M 30 70 Q 150 -10 270 70` punteada, y un avión sobre `offset-path` del mismo trazado con `offset-rotate: auto`, en bucle de 1.1 s (R8.1).

- [ ] **Step 1: Tests que fallan.**
  - `render(<AnimatedPrice value={520} format={n => \`US$ ${n}\`} fromRatio={0.6} />)` → muestra `US$ 520`.
  - `value={null}` → `—`.
  - `PlaneLoader` → `getByRole('status')` con el texto por defecto.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** correr → PASS.
- [ ] **Step 5:** stories con un botón que cambia el valor, para ver el conteo; revisar en Storybook.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): add animated price, skeleton and plane loader`.

---

### Task 15: Estructura de la app y búsqueda

**Files:**
- Create: `web/src/app/useSearchState.ts`, `web/src/app/useDebouncedValue.ts`, `web/src/app/providers.tsx`, `web/src/app/App.module.css`
- Create: `web/src/features/search/usePlaceSearch.ts`, `PlaceCombobox.tsx`, `SearchBar.tsx`, `SearchBar.module.css`, `SearchBar.test.tsx`
- Modify: `web/src/app/App.tsx`, `web/src/app/App.test.tsx`

**Interfaces:**
- Consumes: `parseSearchState`, `serializeSearchState`, `SearchState` (Task 11); `allowedMonths`, `monthLabel` (Task 11); `fetchPlaces` (Task 8); `Combobox`, `Button`, `Field`, `Card`, `EmptyState`, `SegmentedControl` (Task 13); `ThemeToggle`, `useTheme` (Task 12).
- Produces:
  - `useSearchState(): [SearchState, (patch: Partial<SearchState>, options?: { history?: 'push' | 'replace' }) => void]`. Lee y escribe `window.location.search` y escucha `popstate`.
  - `useDebouncedValue<T>(value: T, delayMs: number): T`.
  - `usePlaceSearch(query: string): { places: Place[]; isLoading: boolean }`. Usa `useQuery` con key `['places', q]`; solo consulta con 2 caracteres o más y debounce de 200 ms.
  - `PlaceComboboxProps { label: string; selected: Place | null; fallbackCode: string | null; onChange: (place: Place) => void }`. Cada ítem se muestra como `${name} · ${code}`.
  - `SearchBarProps { from: Place | null; to: Place | null; fromCode: string; toCode: string | null; month: string; today: Date; isSearching: boolean; onSubmit: (next: { from: string; to: string; month: string }) => void }`.
  - `AppProviders` con `QueryClient` (`staleTime: 5 min`, `retry: 1`, `refetchOnWindowFocus: false`) y `<MotionConfig reducedMotion="user">`.
  - Header de `App`:
    - logo `Airly` con un punto final en `--color-primary`;
    - lugar para `SegmentedControl` `Calendario` / `Gráfico` (`view`);
    - lugar para `SegmentedControl` chico `US$` / `$` (`currency`);
    - `ThemeToggle`.

    Debajo, `SearchBar` y la sección `<section aria-label="Vista mensual">`.

- [ ] **Step 1: Tests que fallan.**
  - `SearchBar`: escribir `mad`, elegir `Madrid · MAD` y hacer clic en `Buscar` → `onSubmit({ from: 'BUE', to: 'MAD', month: '2026-11' })` (fetch de places mockeado, `today` 2026-11-26).
  - `SearchBar` con destino igual al origen → `Buscar` deshabilitado (Review Focus 5).
  - `App` sin `to` en la URL → muestra `Elegí un destino para ver el mes` y no llama a `/api/month` (Review Focus 5).
  - `App`: clic en el `ThemeToggle` → `document.documentElement.dataset.theme` pasa de `light` a `dark`.
  - `App`: cambiar `Calendario` / `Gráfico` actualiza `view=chart` en `window.location.search` con `replaceState`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - Usar `push` para cambios de `from`, `to` y `month`; `replace` para `filters`, `view`, `currency` y `day`.
  - `SearchBar` guarda lo que se escribe hasta tocar `Buscar`. El mes se elige con un `<select>` de `allowedMonths` mostrados con `monthLabel`.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Stage.** Mensaje: `feat(web): add app shell, url search state and search bar`.

---

### Task 16: Calendario y gráfico (`PriceStage`), con animaciones de los días

**Files:**
- Create: `web/src/features/month-view/PriceStage.tsx`, `PriceStage.module.css`, `DayPrice.tsx`, `DayPrice.module.css`, `useCalendarKeyboard.ts`, `PriceStage.stories.tsx`
- Test: `PriceStage.test.tsx`

**Interfaces:**
- Consumes: `monthGrid`, `GridCell`, `dayAriaLabel`, `monthLabel`, `ViewMode` (Task 11); `priceLevel`, `barHeightPercent`, `formatPrice`, `DaySummary`, `LevelThresholds`, `CurrencyCode` (Task 10); `AnimatedPrice`, `Skeleton`, `PlaneLoader` (Task 14).
- Produces:
  - `PriceStageProps { month: string; summaries: DaySummary[]; thresholds: LevelThresholds | null; range: { min: number; max: number } | null; cheapestDate: string | null; selectedDate: string | null; view: ViewMode; currency: CurrencyCode; isLoading: boolean; direction: 1 | -1; dataVersion: number; onSelect: (date: string) => void }`. `dataVersion` es el `dataUpdatedAt` de la query y dispara la cascada de entrada.
  - `useCalendarKeyboard(params: { cells: GridCell[]; summaries: DaySummary[]; selectedDate: string | null; view: ViewMode; onSelect: (date: string) => void }): { getTabIndex: (date: string) => 0 | -1; onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, date: string) => void; registerRef: (date: string) => (el: HTMLButtonElement | null) => void }`.

- [ ] **Step 1: Tests que fallan** (Motion con `skipAnimations`; `summaries` armados con `makeDay` y `summarizeMonth`):
  - Marzo 2027 renderiza 31 botones de día. El más barato tiene `aria-label` `Sábado 6 de marzo, US$ 520, el más barato`.
  - Los días `past` están `disabled`. Un día `error` tiene la etiqueta `Lunes 8 de marzo, no se pudo consultar` (R2.6).
  - Con el foco en el 6: ArrowRight → `onSelect('2027-03-07')` y foco en el 7; ArrowDown → `'2027-03-13'`; Home → primer día no pasado. Las flechas saltan los días pasados (R10.4).
  - Con `view='chart'` quedan los mismos 31 botones con las mismas etiquetas (R2.4, R8.3).
  - Con `isLoading` se ve `role="status"` `Buscando en todos los proveedores…` (R8.1).
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** La pieza clave es que cada día es **un solo `motion.button` con key = fecha** en los dos modos.
  - **Calendario:** contenedor CSS grid de 7 columnas; cada día ubicado con `gridColumnStart: column + 1` y `gridRowStart: row + 1`.
  - **Gráfico:** contenedor flex alineado abajo; cada día con `height: ${barHeightPercent}%`.
  - **Morph (R8.3):** `layout` con `transition.layout = { duration: 0.6, ease: [0.2, 0.8, 0.2, 1], delay: dayIndex × 0.012 }`. Número y precio se desvanecen en modo gráfico.
  - **Encabezados:** `L M M J V S D` se desvanece en gráfico; el eje con días 1, 6, 11, 16, 21, 26 y 31 aparece.
  - **Cascada (R8.2):** cuando cambia `dataVersion`, cada día entra de `{ opacity: 0, y: 10, scale: 0.85 }` con `delay = (column + row) × 0.045` y `AnimatedPrice fromRatio={0.6}`. Los cambios de filtro usan el `AnimatedPrice` sin `fromRatio` (R8.6).
  - **Mes nuevo (R8.5):** `AnimatePresence mode="popLayout" custom={direction}` sobre un contenedor con key = mes; entra desde `x: direction × 36` con opacidad 0, en 0.35 s.
  - **Carga (R8.1):** con `isLoading`, un `Skeleton` por celda y `PlaneLoader` encima.
  - **Clases** por `priceLevel` (`low`, `mid`, `high`) y por estado:
    - `none`: opacidad .45;
    - `past`: deshabilitado;
    - `error`: muestra `!`;
    - `selected`: `--ring-selected`;
    - `cheapest`: `★`.
  - **Contenedor:** `role="group"` con `aria-label` `Precios de <monthLabel>`. Es un refinamiento de design §6: `role="grid"` exige filas, y las filas romperían el morph. La navegación con flechas usa tabindex móvil (un solo día con `tabIndex` 0).
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5: Revisar en Storybook.** La story `PriceStage` tiene controles para `view`, `isLoading` y mes. Comprobar el morph, la cascada, el deslizamiento de mes y la carga en los dos temas.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): add animated calendar/chart price stage`.

---

### Task 17: Panel del día y fila de vuelo

**Files:**
- Create: `web/src/features/month-view/DayPanel.tsx`, `DayPanel.module.css`, `FlightRow.tsx`, `FlightRow.module.css`, `DayPanel.stories.tsx`
- Test: `DayPanel.test.tsx`

**Interfaces:**
- Consumes: `DaySummary`, `formatPrice`, `CurrencyCode` (Task 10); `estimateBaggage`, `BaggageStatus` (Task 9); `formatSchedule`, `formatDuration`, `formatStops`, `airlinesLabel`, `formatDayTitle` (Task 11); `Badge`, `EmptyState`, `Button`, `Card` (Task 13).
- Produces:
  - `DayPanelProps { summary: DaySummary | null; toPrice: (flight: Flight) => number; currency: CurrencyCode }`.
  - `FlightRowProps { flight: Flight; price: string; baggage: BaggageStatus }`.

- [ ] **Step 1: Tests que fallan.**
  - Con 3 vuelos: título `Sábado 6 de marzo`, subtítulo `3 opciones · más barato primero`, y la primera fila con el precio mínimo (R4.1).
  - Una fila muestra `LATAM`, `06:10 → 06:30 +1 · 19h 20m · 1 escala · GRU` y `US$ 520` (R4.2).
  - Badges según la valija:
    - `included` → `Valija incluida · est.`;
    - `notIncluded` → `Sin valija · est.`;
    - `unknown` → `Valija: sin dato · est.` (R5.2).
  - Con `selfTransfer: true` aparece `Autotransferencia`.
  - El link `Ver ofertas ↗` tiene `href` igual a `bookingUrl`, `target="_blank"` y `rel="noopener noreferrer"` (R4.3).
  - Estado `none` → `No hay vuelos con estos filtros este día.` y `Probá con otro día o sacá un filtro.` (R4.4). Estado `error` → `No se pudo consultar este día.`. `summary` null → `Elegí un día del calendario`.
  - Con 13 vuelos se ven 10 y un botón `Ver más (3)` que muestra el resto.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.**
  - **Panel (R8.4):** `AnimatePresence mode="wait"` con key = fecha; entra de `{ x: 18, opacity: 0 }`.
  - **Filas:** `staggerChildren: 0.07` y `delayChildren: 0.08`.
  - **Tonos de `Badge`:** `positive`, `negative`, `neutral` y `warning` para la autotransferencia.
- [ ] **Step 4:** correr → PASS.
- [ ] **Step 5:** story con los casos (vuelos, vacío, error, 13 vuelos); revisar el deslizamiento y la cascada de filas en Storybook.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): add day panel with flight rows and booking links`.

---

### Task 18: Vista mensual conectada: datos, filtros, navegación y moneda

**Files:**
- Create: `web/src/features/month-view/useMonthFlights.ts`, `useFx.ts`, `useMonthSummary.ts`
- Create: `FiltersBar.tsx`, `FiltersBar.module.css`, `MonthNavigator.tsx`, `FreshnessNote.tsx`, `FxNote.tsx`, `MonthView.tsx`, `MonthView.module.css`
- Test: `useMonthSummary.test.ts`, `FiltersBar.test.tsx`, `MonthView.test.tsx`
- Modify: `web/src/app/App.tsx` (renderiza `MonthView` y conecta el `US$`/`$` del header a `useFx`), `web/src/app/App.test.tsx`

**Interfaces:**
- Consumes: `fetchMonth`, `fetchFx`, `ApiError` (Task 8); `summarizeMonth`, `cheapestDay`, `oldestFetchedAt`, `priceIn`, `levelThresholds`, `FxRates` (Task 10); `formatFreshness`, `isAllowedMonth`, `shiftMonth`, `monthLabel`, `SearchState` (Task 11); `PriceStage` (Task 16); `DayPanel` (Task 17); componentes de las Tasks 13 y 14.
- Produces:
  - `useMonthFlights(params: { from: string; to: string | null; month: string }): { query: UseQueryResult<MonthResponse, ApiError>; refresh: () => Promise<void>; isRefreshing: boolean }`. Key `['month', from, to, month]`; solo consulta si `to` existe y es distinto de `from`; sin `placeholderData`. `refresh` hace `fetchMonth({ …, refresh: true })` y `setQueryData`.
  - `useFx(enabled: boolean): { rates: FxRates | null; updatedAt: string | null; isUnavailable: boolean }`, con `staleTime` de 1 h.
  - `useMonthSummary(input: { data: MonthResponse | undefined; filters: FlightFilters; currency: CurrencyCode; rates: FxRates | null }): { summaries: DaySummary[]; thresholds: LevelThresholds | null; cheapest: DaySummary | null; range: { min: number; max: number } | null; toPrice: (flight: Flight) => number }`.
  - `FiltersBarProps { filters: FlightFilters; onChange: (filters: FlightFilters) => void }`. Contiene:
    - un grupo `role="radiogroup"` `aria-label="Escalas"` con `Directo` y `Hasta 1 escala`;
    - un `ToggleChip` `role="switch"` `🧳 Valija incluida (est.)`.
  - `MonthNavigatorProps { month: string; today: Date; onChange: (month: string, direction: 1 | -1) => void }`. Las flechas se deshabilitan en los extremos de `allowedMonths`.
  - `FreshnessNoteProps { fetchedAt: string | null; stale: boolean; isRefreshing: boolean; onRefresh: () => void }`.
    - Normal: `Precios de hace 2 h · Actualizar`.
    - Con `stale`, agrega `Google bloqueó la búsqueda; mostrando precios guardados`.
  - `FxNoteProps { tarjeta: number; oficial: number; updatedAt: string }`. Muestra `Cotización: dólar tarjeta $ 1.550 · oficial $ 1.190 (cabotaje) · 26/11 14:30` (R6.3).
  - `MonthViewProps { state: SearchState; onStateChange: (patch: Partial<SearchState>) => void; rates: FxRates | null; today: Date }`.
    - Layout de dos columnas `1.35fr 1fr`: `FiltersBar` arriba, `MonthNavigator` + `PriceStage` + `FreshnessNote` a la izquierda, `DayPanel` a la derecha.
    - Early returns, en orden:
      - sin destino → `EmptyState` `Elegí un destino para ver el mes`;
      - `PROVIDER_BLOCKED` → `EmptyState` `Google pidió verificación y bloqueó la búsqueda` con descripción `Esperá unos minutos y probá de nuevo.` y botón `Reintentar`;
      - otro error → `No pudimos traer los precios` con `Reintentar`.
    - La carga se resuelve con `PriceStage isLoading`.
    - Día elegido = `state.day ?? cheapest?.date ?? null` (R4.5).
    - Sin día elegible → aviso `No quedan días para consultar en este mes. Probá con el siguiente.`.
    - El `$` del header se deshabilita con `title="No pudimos obtener la cotización del dólar"` cuando `useFx` da `isUnavailable` (R6.4).

- [ ] **Step 1: Tests que fallan.** `MonthView.test.tsx` y `App.test.tsx` usan `fetch` mockeado con `makeMonth` y `makeFx`, y un `QueryClient` nuevo por test. El mes de prueba es `2027-03` con:
  - el 6 con solo LATAM con escala (US$ 520, `LA`);
  - el 9 con solo un directo de Aerolíneas (US$ 612, `AR`);
  - el 12 con solo `FO` y `ZZ`.

  Tests:
  - `selects cheapest day by default`: el panel muestra `Sábado 6 de marzo` (R4.5).
  - `toggling Directo recalculates without refetch`:
    - el botón del 6 pasa a `Sábado 6 de marzo, sin vuelos con estos filtros`;
    - el panel pasa a `Martes 9 de marzo`;
    - `fetch` de `/api/month` se llamó una sola vez (R3.4).
  - `bag filter hides notIncluded and unknown`: con el switch prendido, el botón del 12 queda `sin vuelos con estos filtros` (R3.3, R5.3).
  - `ARS converts with tarjeta and shows fx note`: con `$` activo se ve `$ 806.000` y el texto de `FxNote` (R6.2, R6.3).
  - `fx unavailable disables pesos` (en `App.test.tsx`): `/api/fx/usd-ars` responde 503 → la opción `$` está deshabilitada y tiene el `title` esperado (R6.4).
  - `freshness note refreshes`: se ve `Precios de hace 2 h · Actualizar`; al hacer clic en `Actualizar` se llama a `/api/month?…&refresh=true` (R2.8).
  - `blocked shows message and retry`: un 503 `PROVIDER_BLOCKED` muestra el mensaje de bloqueo (R9.1).
  - `only past days shows next-month hint`: Review Focus 1.
  - `month switch never shows stale data`: el mes A responde tarde y el B rápido; después de cambiar a B y de que llegue A, solo se ven datos de B (Review Focus 4).
  - `FiltersBar`: con `Directo` llama a `onChange({ stops: 'direct', bagIncluded: false })`; el switch de valija cambia `bagIncluded`.
  - `useMonthSummary`: en ARS los `thresholds` se calculan sobre los precios convertidos.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** correr → PASS.
- [ ] **Step 5: Verificar en el navegador.** Con `npm run dev` y `?from=BUE&to=MAD&month=<mes siguiente>`, comparar con la demo `.superpowers/brainstorm/*/content/animaciones.html`: R8.1, R8.2, R8.3, R8.4, R8.5 y R8.6 con datos reales.
- [ ] **Step 6: Stage.** Mensaje: `feat(web): wire month view with data, filters, navigation and currency`.

---

### Task 19: Verificación integral

**Files:**
- Modify: `README.md` (scripts `storybook` y `contrast`; nota sobre el bloqueo de Google y `refresh`), y lo que salga de la verificación.

- [ ] **Step 1: Chequeos automáticos.** `npm test` → todo en verde. Además:
  - `npm run lint` → sin errores;
  - `npx --prefix web tsc --noEmit -p web/tsconfig.app.json` → sin errores;
  - `npm --prefix web run contrast` → OK.
- [ ] **Step 2:** `uv --directory api run pytest -m live -v` → PASS.
- [ ] **Step 3: Recorrido completo en el navegador.** Con `npm run dev`, abrir `http://localhost:5173/?from=BUE&to=MAD&month=<mes siguiente>` y revisar:
  - búsqueda con avión y cascada;
  - el día más barato elegido solo;
  - `Directo` y `Valija` cambian precios al instante, con un único `GET /api/month` en la pestaña Network;
  - `Calendario` ↔ `Gráfico` con morph;
  - el panel y `Ver ofertas ↗`, que abre la página de booking de Google Flights en otra pestaña;
  - flechas del mes con deslizamiento;
  - `US$`/`$` con la nota de cotización;
  - ☾ con revelado circular, y el tema se mantiene al recargar;
  - Atrás y Adelante del navegador restauran la búsqueda;
  - navegación con teclado;
  - con "Reducir movimiento" de macOS activado, no hay animaciones;
  - ventana de 1024 px sin scroll horizontal.
- [ ] **Step 4:** capturas de pantalla de la vista mensual en claro y oscuro (sirven para un PR futuro).
- [ ] **Step 5: Stage.** Mensaje: `docs: document setup, scripts and verification`. Si el usuario lo pide, hacer los commits atómicos en el orden de las tareas, con los mensajes sugeridos.

---

## Cambio 2026-11-26: "Precio con valija" (R3.3, R5)

El usuario eligió reemplazar el filtro "Valija incluida" por "Precio con valija". Fuente de datos de tarifas: `.superpowers/airly-v1-artifacts/bag-fees-research.md` (solo filas CONFIRMED).

### Task 20: Dominio de precio con valija

**Files:**
- Create: `web/src/domain/bagFees.ts`, `bagCost.ts`, `flightPrice.ts` (cada uno con `.spec.ts`)
- Modify: `web/src/domain/flightFilters.ts`, `monthPrices.ts`, `monthOverview.ts`, `currency.ts`, `dayPanel.ts`, `searchState.ts` y sus specs
- Modify, solo para que compile y los tests sigan en verde: `web/src/features/month-view/useMonthSummary.ts`, `FiltersBar.tsx`, `DayPanel.tsx`, `FlightRow.tsx` y sus tests

**Interfaces:**
- Produces:
  - **`bagFees.ts`:**
    - `interface BagFee { byScope: Partial<Record<RouteScope, number>>; source: string; checkedAt: string }`
    - `BAG_FEES: ReadonlyMap<string, BagFee>` (US$, solo filas confirmadas de la investigación)
    - `bagFeeFor(airlineCode: string, scope: RouteScope, fees?: ReadonlyMap<string, BagFee>): number | null`
  - **`bagCost.ts`:**
    - `type BagCost = { kind: 'included' } | { kind: 'fee'; usd: number } | { kind: 'unknown' }`
    - `bagCost(flight: Flight, policies?: ReadonlyMap<string, BaggagePolicy>, fees?: ReadonlyMap<string, BagFee>): BagCost`
    - Usa la aerolínea del primer tramo y `routeScope(departure.country, arrival.country)`:
      - política `included` → `included`;
      - si no, tarifa conocida → `fee`;
      - si no → `unknown`.
  - **`currency.ts`:** `priceIn(flight, currency, rates, extraUsd = 0)`. Suma `extraUsd` antes de convertir, con la misma cotización que el vuelo (R5.6).
  - **`flightPrice.ts`:**
    - `interface PriceOptions { currency: CurrencyCode; rates: FxRates | null; withBag: boolean }`
    - `displayPrice(flight: Flight, options: PriceOptions): number | null`. Con `withBag`, `unknown` devuelve `null`.
  - **`flightFilters.ts`:** `FlightFilters { stops: StopsFilter; withBag: boolean }` (renombra `bagIncluded`). `matchesFilters` aplica solo las escalas.
  - **`monthPrices.ts`:** `summarizeMonth(days, filters, toPrice: (flight: Flight) => number | null)`. `DaySummary` suma `unpricedFlights: Flight[]`: vuelos que pasan las escalas pero tienen precio `null`. No cuentan para `minPrice` ni para `state`.
  - **`dayPanel.ts`:** `baggageBadge(cost: BagCost, status: BaggageStatus, withBag: boolean, feeLabel: string | null): BaggageBadge`. Devuelve los textos y tonos exactos de R5.5:
    - incluida → positive;
    - `+fee` → neutral;
    - "Incluye valija (+…)" → positive;
    - "Sin valija" → negative;
    - sin dato → neutral.
  - **`searchState.ts`:** la clave `bag` de la URL se mapea a `filters.withBag`.
  - **`FiltersBar.tsx`:** el chip dice `🧳 Precio con valija`.

- [ ] **Step 1: Tests que fallan.**

```ts
expect(bagCost(flightOn('IB', 'AR', 'ES'), testPolicies, testFees)).toEqual({ kind: 'fee', usd: 70 })
expect(bagCost(flightOn('XX', 'AR', 'ES'), includedPolicies, testFees)).toEqual({ kind: 'included' })
expect(bagCost(flightOn('ZZ', 'AR', 'ES'), testPolicies, testFees)).toEqual({ kind: 'unknown' })
expect(bagCost(flightWithLegs(['IB', 'ZZ']), testPolicies, testFees).kind).toBe('fee')
expect(priceIn(makeFlight({ price: 520 }), 'USD', null, 70)).toBe(590)
expect(priceIn(makeFlight({ price: 520 }), 'ARS', { tarjeta: 1550, oficial: 1190 }, 70)).toBe(914500)
expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: true })).toBeNull()
expect(displayPrice(unknownFlight, { currency: 'USD', rates: null, withBag: false })).toBe(unknownFlight.price)
```

Más tests:
- `summarizeMonth`: un día con solo vuelos de precio `null` queda en estado `none`, con `unpricedFlights` lleno y `minPrice` en `null`. El mínimo ignora los vuelos sin precio.
- `matchesFilters` con `withBag: true` ya no excluye vuelos.
- `parseSearchState('bag=1').filters.withBag === true`, y el round-trip se mantiene.
- `baggageBadge` devuelve exactamente los cinco textos de R5.5.
- `bagFeeFor` usa una tabla de prueba. Cada entrada real de `BAG_FEES` tiene `source` con `https://` y `checkedAt` con formato `YYYY-MM-DD`.

- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** implementar y cargar `BAG_FEES` con las filas CONFIRMED de la investigación. Las que estén en otra moneda se cargan en US$, con la conversión que figura en la investigación.
- [ ] **Step 4:** `npm --prefix web run test -- --run`, `npm --prefix web run lint` y `npm --prefix web run build` → todo en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): estimate checked-bag cost and price flights with bag`.

### Task 21: Pantalla de precio con valija y verificación

**Files:**
- Modify: `web/src/features/month-view/FlightRow.tsx`, `DayPanel.tsx` (+css), `MonthView.test.tsx`, `DayPanel.test.tsx`, `DayPanel.stories.tsx`, `README.md`

**Interfaces:**
- Consumes: Task 20.
- Produces:
  - `DayPanelProps` suma `withBag: boolean`.
  - `FlightRowProps { flight; price: string; badge: BaggageBadge }`. La fila ya no calcula la valija; recibe la etiqueta lista.

- [ ] **Step 1: Tests que fallan.**
  - `MonthView`: con un mes de prueba donde el día 6 tiene IB (US$ 520, tarifa de valija 70) y el día 9 tiene una aerolínea sin dato (US$ 400):
    - con el filtro apagado, el más barato es el 9 (US$ 400);
    - al prender "🧳 Precio con valija", el más barato pasa a ser el 6 (US$ 590), el día 9 queda sin precio y `/api/month` se llamó una sola vez (R3.4).
  - `DayPanel` con el filtro prendido:
    - la fila de IB muestra `US$ 590` e `Incluye valija (+US$ 70) · est.`;
    - el vuelo sin dato aparece debajo del encabezado `Sin dato de valija`, con su tarifa sin valija y `Valija: sin dato · est.`.
  - Con el filtro apagado, la fila de IB muestra `US$ 520` y `Valija +US$ 70 · est.`.
  - En pesos (tarjeta 1550), la etiqueta dice `Incluye valija (+$ 108.500) · est.`.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** todos los checks en verde (`npm test`, lint, build, build-storybook, contrast).
- [ ] **Step 5: Verificar en el navegador con datos reales.** Con `npm run dev` y `?from=BUE&to=MAD&month=<mes siguiente>`:
  - prender "Precio con valija" y comprobar que los precios suben, que el día más barato puede cambiar y que no hay una consulta nueva;
  - revisar la sección "Sin dato de valija" del panel.

  Guardar capturas antes/después (filtro apagado/prendido, claro y oscuro) en `.superpowers/airly-v1-artifacts/screenshots/`.
- [ ] **Step 6:** README: explicar cómo se estima la valija y sus límites.
- [ ] **Step 7: Commit.** Mensaje: `feat(web): show price with bag in calendar and day panel`.

### Task 22: Estimado genérico de valija (R5.3)

**Files:**
- Modify: `web/src/domain/bagFees.ts`, `bagCost.ts`, `dayPanel.ts` (o el módulo de la fila, `flightRowView`) y sus specs
- Modify, si hace falta: `web/src/features/month-view/DayPanel.test.tsx`, `MonthView.test.tsx`

**Interfaces:**
- **`bagFees.ts`:** `genericFeeFor(scope: RouteScope, fees?: ReadonlyMap<string, BagFee>): number | null`. Es la mediana de todas las tarifas conocidas para ese `scope`, o `null` si no hay ninguna.
- **`bagCost.ts`:** `BagCost` suma `{ kind: 'generic'; usd: number }`. El orden de decisión es:
  1. política `included` → `included`;
  2. tarifa de la aerolínea → `fee`;
  3. `genericFeeFor(scope)` → `generic`;
  4. si no hay nada → `unknown`.
- **Precio y etiqueta:** `displayPrice` trata `generic` igual que `fee`. La etiqueta usa los textos de R5.5 con `~` y `est. genérica`.

- [ ] **Step 1: Tests que fallan.**

```ts
expect(genericFeeFor('intercontinental', new Map([['AA', fee({ intercontinental: 70 })], ['DL', fee({ intercontinental: 60 })]]))).toBe(65)
expect(genericFeeFor('regional', new Map())).toBeNull()
expect(bagCost(flightOn('IB', 'AR', 'ES'), noPolicies, aaDlFees)).toEqual({ kind: 'generic', usd: 65 })
expect(bagCost(flightOn('AA', 'AR', 'US'), noPolicies, aaDlFees)).toEqual({ kind: 'fee', usd: 70 })
expect(bagCost(flightOn('XX', 'AR', 'CL'), noPolicies, aaDlFees)).toEqual({ kind: 'unknown' })
```

Más tests:
- Las etiquetas `Valija ~US$ 65 · est. genérica` (filtro apagado) e `Incluye valija (~+US$ 65) · est. genérica` (filtro prendido).
- Con el filtro prendido, un vuelo `generic` cuenta para el mínimo del día y no aparece en "Sin dato de valija".

- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** todos los checks en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): fall back to a generic bag estimate per route type`.

### Task 23: Cargar las tarifas investigadas en el navegador

**Files:**
- Modify: `web/src/domain/bagFees.ts`, `bagFees.spec.ts`, `baggagePolicy.ts` (solo si la investigación confirma tarifas que incluyen valija) y su spec

**Fuente:** `.superpowers/airly-v1-artifacts/bag-fees-browser-research.md`, solo filas CONFIRMED.

- [ ] **Step 1:** agregar al spec las aserciones de las filas nuevas → FAIL.
- [ ] **Step 2:** cargar los datos → PASS. Todos los checks en verde.
- [ ] **Step 3: Commit.** Mensaje: `feat(web): load browser-researched bag fees`.

### Task 24: Paleta Índigo (R7.1, design §7)

**Files:**
- Modify: `web/src/design-system/tokens.css`, `web/scripts/contrast.mjs` (solo si un par nuevo lo requiere), `web/.storybook/preview.tsx` (solo si menciona los nombres viejos), `README.md` (si nombra la paleta)

**Valores:** la tabla de tokens de design §7 ("Índigo claro / Índigo oscuro"). Los colores de precio no cambian.

- [ ] **Step 1:** reemplazar los valores semánticos de `[data-theme='light']` y `[data-theme='dark']` en `tokens.css` por los de la tabla. Si los primitivos (escalas `blue`, `navy`, `amber`) quedan sin uso, reemplazarlos por escalas `indigo` y `lavender`. No dejar colores huérfanos.
- [ ] **Step 2:** `npm --prefix web run contrast`. Si algún par queda por debajo de 4.5, ajustar ese token lo mínimo posible, manteniendo el tono, y anotar el cambio.
- [ ] **Step 3:** `npm test` (raíz), `npm run lint`, `npm --prefix web run build` y `npm --prefix web run build-storybook` → todo en verde.
- [ ] **Step 4: Commit.** Mensaje: `feat(web): switch to the Índigo palette`.

### Task 25: Valija con ícono, color y tooltip (R5.5)

**Files:**
- Create: `web/src/design-system/Tooltip/` (`.tsx`, `.module.css`, `.stories.tsx`, `.test.tsx`; exportar en `index.ts`)
- Create: `web/src/features/month-view/BagIndicator.tsx` (+ `.module.css`, `.test.tsx`, `.stories.tsx`), `BagLegend.tsx` (+ css)
- Modify: `web/src/domain/dayPanel.ts` (o `flightRowView.ts`) y sus specs, `FlightRow.tsx` y css, `DayPanel.tsx`, los tests de `DayPanel` y `MonthView` que buscaban los textos viejos, `README.md`

**Interfaces:**
- **Dominio:**
  - `type BagIndicatorKind = 'included' | 'fee' | 'generic' | 'notIncluded' | 'unknown'`
  - `interface BagIndicatorView { kind: BagIndicatorKind; title: string; detail: string }`
  - `bagIndicator(cost: BagCost, status: BaggageStatus, withBag: boolean, feeLabel: string | null, scope: RouteScope): BagIndicatorView`. Reemplaza a `baggageBadge` y devuelve los textos exactos de R5.5. Si `baggageBadge` queda sin uso, se borra.
  - `flightRowView` pasa a devolver `bag: BagIndicatorView` en lugar de `badge`.
- **`TooltipProps { content: ReactNode; children: ReactElement }`:**
  - envuelve un disparador enfocable;
  - se muestra con hover y con foco;
  - se oculta con mouseleave, blur o Escape;
  - `role="tooltip"` con `id` de `useId`, y `aria-describedby` en el disparador;
  - se posiciona arriba y centrado, con tokens y sin librerías;
  - la transición de opacidad respeta `prefers-reduced-motion`.
- **`BagIndicatorProps { bag: BagIndicatorView }`:**
  - un `<span tabIndex={0} role="img" aria-label="<title>. <detail>">` con un SVG de valija de 18 px, dentro de `Tooltip`;
  - el contenido del tooltip es `title` en negrita y `detail` debajo;
  - colores por token:
    - incluida → `--color-price-low`;
    - fee y genérico → `--color-price-mid`;
    - no incluida → `--color-price-high`;
    - sin dato → `--color-text-muted`;
  - el genérico lleva contorno punteado;
  - las marcas son ✓, +, +, tachada y ?, como en el mockup `.superpowers/brainstorm/38533-1795732991/content/valija-iconos.html` (opción A, sin el monto al lado).
- **`FlightRowProps { flight; price: string; bag: BagIndicatorView }`:** `BagIndicator` va junto al nombre de la aerolínea. La etiqueta de texto desaparece. `Autotransferencia` sigue como `Badge`.
- **`BagLegend`:** una línea al pie del panel con los cinco íconos y las palabras "incluida · se suma · estimado genérico · no incluida · sin dato". Es decorativa para el lector de pantalla (`aria-hidden`), porque cada ícono ya tiene su nombre accesible.

- [ ] **Step 1: Tests que fallan.**
  - **`bagIndicator`:** devuelve los diez textos de R5.5 (cinco casos, con el filtro apagado y prendido donde aplica), con `feeLabel` en US$ y en $. El genérico usa la palabra del tipo de vuelo.
  - **`Tooltip`:** está oculto al inicio. Se muestra en hover y en foco. Escape lo oculta. `aria-describedby` apunta al `role="tooltip"`.
  - **`BagIndicator`:**
    - el nombre accesible es `"Incluye valija +US$ 70. Tarifa publicada por la aerolínea · est."` (por ejemplo);
    - la clase de color corresponde al caso;
    - el genérico tiene la clase punteada.
  - **`DayPanel` y `MonthView`:** sin las etiquetas de texto viejas. Encontrar el ícono por su nombre accesible y comprobar el tooltip al enfocarlo.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** `npm test`, lint, build, build-storybook y contrast → todo en verde. Si los colores del ícono sobre la superficie no llegan a 3:1 (contraste de elementos gráficos), ajustar y agregar ese par a `contrast.mjs` con umbral 3.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): show checked-bag status as an icon with tooltip`.

### Task 26: Loader "tablero de partidas" (R8.1)

**Files:**
- Create: `web/src/design-system/DepartureBoard/` (`DepartureBoard.tsx`, `.module.css`, `.stories.tsx`, `.test.tsx`) y su hook `useSplitFlap.ts`
- Create: `web/src/domain/splitFlap.ts` + spec (alfabeto, cantidad de giros por solapa y secuencia determinista con un generador inyectable)
- Modify: `web/src/design-system/index.ts`, `web/src/features/month-view/PriceStage.tsx` (usa `DepartureBoard` en lugar de `PlaneLoader` y recibe `routeCodes`), `MonthView.tsx` (le pasa los códigos de origen y destino), y los tests de `PriceStage`/`MonthView` que buscaban el loader viejo
- Delete: `web/src/design-system/PlaneLoader/` (si queda sin uso)

**Interfaces:**
- **`DepartureBoardProps { from: string; to: string; label?: string }`:**
  - `label` por defecto: `Buscando en todos los proveedores…`;
  - `role="status"` con el texto;
  - las solapas son `aria-hidden`.
- **`useSplitFlap(target: string, options?: { random?: () => number; reduced?: boolean }): string`:** devuelve los caracteres que se muestran.
- **Solapas:**
  - cada una gira entre 6 y 6+2·i veces cada ~90 ms antes de fijarse en su letra;
  - el ciclo se repite cada 2,8 s mientras el componente esté montado;
  - con movimiento reducido muestra los códigos fijos;
  - se limpia todo timer al desmontar.
- **Estilo:** como la opción B del mockup `.superpowers/brainstorm/38533-1795732991/content/loaders.html`:
  - solapas con fondo `--color-text` y letra `--color-surface`, con una línea a la mitad;
  - un avión que apunta a la derecha entre los dos códigos, en `--color-primary`;
  - giro `rotateX` de 180 ms.

- [ ] **Step 1: Tests que fallan.**
  - `splitFlap`: la secuencia de cada solapa termina en su letra objetivo y el largo de los giros respeta la fórmula.
  - `DepartureBoard`:
    - `role="status"` con el texto por defecto;
    - con timers falsos, al final se leen `BUE` y `MAD`;
    - con movimiento reducido, los códigos aparecen de entrada;
    - no quedan timers al desmontar.
  - `PriceStage` con `isLoading` muestra el tablero con los códigos que recibe.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** `npm test`, lint, build, build-storybook y contrast → todo en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): replace plane loader with a departure board`.

### Task 27: Costos en el gráfico de barras (R2.3)

**Files:**
- Create: `web/src/domain/chartScale.ts` + spec (marcas del eje y formato compacto), `web/src/domain/monthStats.ts` + spec (mínimo, promedio y máximo de los días con precio)
- Modify: `web/src/features/month-view/PriceStage.tsx` (+ css): eje, líneas guía, resumen; `DayPrice.tsx` (+ css): cartel y tooltip en modo gráfico; los tests de `PriceStage`
- Reusa: el `Tooltip` del Design System (Task 25)

**Interfaces:**
- **`chartScale.ts`:**
  - `chartTicks(range: { min: number; max: number }): { value: number; percent: number }[]`. Devuelve mínimo, medio (redondeado) y máximo; `percent` sale de `barHeightPercent`. Si `min === max`, una sola marca.
  - `compactAxisLabel(value: number, currency: CurrencyCode): string`:
    - en USD → `664` o `1,26k`;
    - en ARS → `950k` o `1,18M`;
    - coma decimal y hasta 2 decimales.
- **`monthStats.ts`:** `monthStats(summaries: DaySummary[]): { min: number; average: number; max: number } | null`. El promedio va redondeado.
- **Textos:**
  - `chartFlagLabel(price, currency, isCheapest)` → `★ US$ 664` o `US$ 871`;
  - `barTooltip(date, price, currency)` → `US$ 1.261 · Domingo 13 de diciembre`;
  - `statsSummary(stats, currency)` → `Mín US$ 664 · Promedio US$ 1.130 · Máx US$ 1.655`.

  Van en el dominio, en `chartScale.ts` o en un `chartText.ts`, con su spec.
- **Pantalla:**
  - el eje, las líneas guía, el resumen y los carteles aparecen solo en modo gráfico y con la misma transición que las marcas del eje que ya existen;
  - en modo calendario nada cambia;
  - el tooltip de cada barra usa `Tooltip` y no reemplaza al `aria-label` del día, que ya incluye el precio;
  - el eje y las líneas son `aria-hidden`;
  - el resumen es texto visible normal.

- [ ] **Step 1: Tests que fallan.**
  - **Funciones de dominio:**
    - `chartTicks({ min: 664, max: 1655 })` → valores `[664, 1160, 1655]` con `percent` `[15, ~57.5, 100]`;
    - `compactAxisLabel(1261, 'USD') === '1,26k'`, `compactAxisLabel(664, 'USD') === '664'`, `compactAxisLabel(1180000, 'ARS') === '1,18M'` y `compactAxisLabel(950000, 'ARS') === '950k'`;
    - `monthStats`, que ignora los días sin precio, y `null` si no hay ninguno.
  - **`PriceStage` en modo gráfico:**
    - los tres valores del eje;
    - el cartel `★ …` en el día más barato y el del día elegido;
    - el resumen con el texto exacto;
    - el tooltip de una barra al enfocarla.
  - **`PriceStage` en modo calendario:** no se ve el eje ni el resumen.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** `npm test`, lint, build, build-storybook y contrast → todo en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): show prices, axis and summary in the bar chart`.

### Task 28: Bienvenida sin destino (R2.9)

**Files:**
- Create: `web/src/domain/suggestedDestinations.ts` + spec (lista fija; `suggestionsFor(origin: string): Suggestion[]` omite el origen), `web/src/features/welcome/` (`Welcome.tsx`, `RouteDrawAnimation.tsx`, `useSuggestionCycle.ts`, `.module.css`, tests y story)
- Modify: `MonthView.tsx` (la rama "sin destino" muestra `Welcome` en lugar de `EmptyState`), `App.tsx` (un clic en un chip aplica `to` con la misma lógica de historial que `Buscar`), tests de `App`/`MonthView` que buscaban "Elegí un destino para ver el mes"

**Interfaces:**
- **`Suggestion { code: string; name: string }`:** lista exacta en este orden: MAD Madrid, MIA Miami, RIO Río de Janeiro, SCL Santiago, NYC Nueva York, ROM Roma, BRC Bariloche, CUN Cancún.
- **`WelcomeProps { origin: string; onPick: (code: string) => void }`.**
- **`useSuggestionCycle(count: number, periodMs = 4000, reduced: boolean): number`:**
  - devuelve el índice activo;
  - con `reduced` vale siempre 0;
  - limpia el intervalo al desmontar.
- **`RouteDrawAnimation`:**
  - SVG con la ruta punteada de fondo y una ruta encima que se dibuja (`stroke-dashoffset`);
  - avión sobre `offset-path` que apunta a la derecha, con `offset-rotate: auto`;
  - pin que cae;
  - el nombre del destino activo;
  - ciclo de 4 s sincronizado con el índice;
  - como la opción 1 del mockup `.superpowers/brainstorm/38533-1795732991/content/sin-destino-animaciones.html`;
  - tokens Índigo y `prefers-reduced-motion`.
- **Chips:** son `button` comunes, sin `aria-pressed`, porque no son interruptores. La clase de "iluminado" va en el chip del índice activo y es solo visual.

- [ ] **Step 1: Tests que fallan.**
  - **`suggestionsFor`:**
    - con `'BUE'` devuelve las 8 sugerencias;
    - con `'MAD'` devuelve 7 sin Madrid;
    - el orden es el de la lista.
  - **`useSuggestionCycle`:**
    - con timers falsos avanza cada 4 s y vuelve a 0 al final;
    - con `reduced` queda en 0;
    - limpia el intervalo al desmontar.
  - **`Welcome`:**
    - muestra el título y el texto exactos, los chips con su nombre y los tres pasos;
    - un clic en "Madrid" llama a `onPick('MAD')`.
  - **`App`:** sin `to`, se ve "¿A dónde querés volar?". Al hacer clic en "Miami", la URL tiene `to=MIA`, el historial creció en 1 y se pidió `/api/month?…destination=MIA`.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** `npm test`, lint, build, build-storybook y contrast → todo en verde. Verificar con la API real que los 8 códigos resuelven (`curl localhost:8787/api/places?q=<código>`) mientras corre `npm run dev`. No hacer consultas de meses.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): welcome screen with suggested destinations`.

---

## Cambio 2026-11-26: vuelo más justo y filas clickeables (R2.10, R4.1, R4.3, R4.6)

**Review Focus de este bloque**
1. **Un solo vuelo en el día:** es a la vez el más justo, el más barato y el más rápido. Lleva los tres chips, aparece una vez y la normalización no divide por cero. → Task 29.
2. **Todos los vuelos con el mismo precio o la misma duración:** la normalización da 0 en ese eje y decide el otro, sin `NaN`. → Task 29.
3. **"Precio con valija" prendido:** el orden y el ⚖ del mes usan el precio con valija y excluyen los vuelos sin precio. → Tasks 29 y 30.
4. **El ícono de valija dentro de una fila clickeable:** sigue siendo enfocable y su tooltip funciona. No queda un elemento interactivo anidado dentro de `<a>`. → Task 31.
5. **Mes sin días con precio:** no hay ⚖ y el calendario no se rompe. → Task 30.

### Task 29: Dominio del vuelo más justo

**Files:**
- Create: `web/src/domain/fairness.ts` + `fairness.spec.ts`
- Modify: `web/src/domain/dayPanel.ts` (+ spec): `optionsSubtitle` dice "· más justo, más barato y más rápido primero"; constante de chips `HIGHLIGHT_CHIPS`

**Interfaces:**
- Consumes: `Flight` (`durationMinutes`), `DaySummary` (`flights`, `state`, `date`).
- Produces:
  - **`fairness.ts`:**
    - `type Highlight = 'fair' | 'cheap' | 'fast'`
    - `type PriceOf = (flight: Flight) => number | null`
    - `fairestFlight(flights: readonly Flight[], priceOf: PriceOf): Flight | null`
    - `cheapestFlight(flights, priceOf): Flight | null`
    - `fastestFlight(flights, priceOf): Flight | null`
    - `interface RankedFlight { flight: Flight; highlights: Highlight[] }`
    - `orderDayFlights(flights: readonly Flight[], priceOf: PriceOf): RankedFlight[]`
    - `monthFairestDate(summaries: readonly DaySummary[], priceOf: PriceOf): string | null`
    - Los vuelos con `priceOf === null` se ignoran.
  - **`dayPanel.ts`:** `HIGHLIGHT_CHIPS: Record<Highlight, string>` = `{ fair: '⚖ Más justo', cheap: '★ Más barato', fast: '⚡ Más rápido' }`.

- [ ] **Step 1: Tests que fallan.** Los vuelos se arman con `makeFlight`. A=(US$ 619, 1015 min), B=(US$ 664, 715 min), C=(US$ 1085, 675 min):

```ts
expect(fairestFlight([A, B, C], p)?.id).toBe(B.id)
expect(cheapestFlight([A, B, C], p)?.id).toBe(A.id)
expect(fastestFlight([A, B, C], p)?.id).toBe(C.id)
expect(orderDayFlights([C, A, B], p).map(r => [r.flight.id, r.highlights])).toEqual([[B.id, ['fair']], [A.id, ['cheap']], [C.id, ['fast']]])
expect(orderDayFlights([A], p)).toEqual([{ flight: A, highlights: ['fair', 'cheap', 'fast'] }])
expect(fairestFlight([A, sameDurationAsA], p)?.id).toBe(A.id)
expect(orderDayFlights([A, B, C, D], p).at(-1)?.flight.id).toBe(D.id)
expect(monthFairestDate(summariesOf({ '2026-12-01': [A], '2026-12-02': [B] }), p)).toBe('2026-12-02')
expect(monthFairestDate([], p)).toBeNull()
expect(fairestFlight([A, unpriced], (f) => (f === unpriced ? null : f.price))?.id).toBe(A.id)
expect(optionsSubtitle(3)).toBe('3 opciones · más justo, más barato y más rápido primero')
```

Más casos:
- `sameDurationAsA`: misma duración que A y precio mayor; con el eje de duración en 0 decide el precio, sin `NaN`.
- D: el resto ordenado por precio después de los tres destacados.
- Si dos vuelos empatan en la suma, gana el más barato; si siguen empatados, el más rápido.

Cubre los puntos 1, 2 y 3 del Review Focus.

- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** checks en verde (`npm test`, lint, build).
- [ ] **Step 5: Commit.** Mensaje: `feat(web): compute fairest, cheapest and fastest flights`.

### Task 30: Chips, orden del panel y ⚖ en calendario y gráfico

**Files:**
- Modify: `web/src/domain/flightRowView.ts` (+ spec): `FlightRowView` suma `highlights: Highlight[]`
- Modify: `web/src/domain/dayView.ts` (+ spec): `DayView` suma `isFairest: boolean` y la etiqueta suma ", vuelo más justo del mes"; `DayViewInput` suma `fairestDate: string | null`
- Modify: `web/src/features/month-view/DayPanel.tsx`, `FlightRow.tsx` (+ css), `PriceStage.tsx`, `DayPrice.tsx` (+ css), `useMonthSummary.ts` / `MonthView.tsx` (calculan `fairestDate` con el mismo `displayPrice` que el resto), tests de `DayPanel`, `PriceStage` y `MonthView`
- Tokens: si el chip "⚡ Más rápido" necesita un color nuevo, agregar `--color-highlight-fast` y `--color-highlight-fast-bg` en los dos temas, más el par en `contrast.mjs` (texto 4.5:1)

**Interfaces:**
- **`DayPanel`:**
  - ordena con `orderDayFlights` usando el mismo precio mostrado;
  - pasa `highlights` a cada fila;
  - `FlightRow` muestra los chips en el orden fair, cheap, fast, con `HIGHLIGHT_CHIPS`;
  - estilo de chip: fair en primario, cheap en `--color-price-low`, fast en el token nuevo.
- **Calendario:**
  - la celda del día con `isFairest` muestra ⚖ junto al número, con borde punteado en `--color-primary`;
  - en modo gráfico, ⚖ va sobre la barra (`aria-hidden`);
  - debajo de la grilla, la leyenda "★ día más barato · ⚖ día con el vuelo más justo".

- [ ] **Step 1: Tests que fallan.**
  - `DayPanel`: con A/B/C, el orden visible es B (chip "⚖ Más justo"), A ("★ Más barato") y C ("⚡ Más rápido"). Un día con un solo vuelo muestra los tres chips en una sola fila.
  - `PriceStage`:
    - el día marcado tiene `aria-label` que termina en ", vuelo más justo del mes" y la clase de borde punteado;
    - la leyenda tiene el texto exacto;
    - en modo gráfico se ve ⚖ sobre esa barra;
    - un mes sin precios no tiene ⚖ (Review Focus 5).
  - `MonthView`: al prender "Precio con valija", el ⚖ del mes se recalcula con el precio con valija (Review Focus 3).
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** `npm test`, lint, build, build-storybook y contrast en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): highlight fairest flight in the day panel and calendar`.

### Task 31: Filas clickeables con hover "barra lateral" (R4.3)

**Files:**
- Modify: `web/src/features/month-view/FlightRow.tsx` (+ css, + test), `web/src/domain/flightRowView.ts` (+ spec): `linkLabel`
- Modify: tests de `DayPanel` y `MonthView` que buscaban "Ver ofertas ↗"
- Reference: opción B en `.superpowers/brainstorm/84056-1795743285/content/filas-clickeables.html`

**Interfaces:**
- **`FlightRowView`** suma `linkLabel: string`, por ejemplo `"Air Europa, US$ 724, abre Google Flights en otra pestaña"`. Se arma en el dominio.
- **Fila con patrón "stretched link":**
  - un `<a href={bookingUrl} target="_blank" rel="noopener noreferrer" aria-label={linkLabel}>` cuyo `::after` cubre toda la fila;
  - el ícono de valija queda por encima del área del link (`position: relative; z-index`), sigue enfocable y su tooltip funciona;
  - nunca hay un elemento interactivo dentro del `<a>`.
- **Hover y `:focus-visible` del link** (`.row:hover` y `.row:has(a:focus-visible)`):
  - barra izquierda que crece (`scaleY` 0 → 1);
  - fondo suave del color principal;
  - el contenido se corre 6 px;
  - el precio pasa a `--color-primary`;
  - la flecha › entra desde la izquierda.

  Todo con tokens de movimiento y sin animación con movimiento reducido.
- **Sin botón "Ver ofertas".**

- [ ] **Step 1: Tests que fallan.**
  - **Link de la fila:**
    - cada fila tiene un link con nombre `linkLabel`, `href` = `bookingUrl`, `target="_blank"` y `rel="noopener noreferrer"`;
    - no existe el texto "Ver ofertas".
  - **Ícono de valija:**
    - se puede enfocar con Tab de forma independiente y muestra su tooltip;
    - no es descendiente del `<a>` (Review Focus 4).
  - **`linkLabel`:** tiene un spec en el dominio.
- [ ] **Step 2:** correr → FAIL. **Step 3:** implementar. **Step 4:** checks en verde.
- [ ] **Step 5: Commit.** Mensaje: `feat(web): make flight rows clickable with a side-bar hover`.

### Task 32: Barras con los colores del calendario (R2.3)

**Files:**
- Modify: `web/src/features/month-view/DayPrice.module.css` (y `PriceStage.module.css` si hace falta), `web/scripts/contrast.mjs`, `PriceStage.test.tsx` si verifica clases de color

**Diseño:**
- En modo gráfico, cada barra usa `--color-price-{low,mid,high}-bg` de relleno, igual que su celda, y un borde de 2 px en `--color-price-{low,mid,high}`, el color del precio de la celda.
- Los tokens `-bar` quedan sin uso: borrarlos de `tokens.css` y de `design.md` §7 si nada más los usa.
- El morph celda ↔ barra mantiene el mismo color de fondo, así que la transición se ve continua.
- `contrast.mjs` agrega el par "borde de barra sobre `--color-surface`" con umbral 3:1, en los dos temas.

- [ ] **Step 1:** test o aserción que falla, si hay una clase o estilo verificable (por ejemplo la clase de nivel ya existente). Si solo cambia CSS, la verificación es `contrast` más la revisión visual.
- [ ] **Step 2:** implementar. **Step 3:** `npm test`, lint, build, build-storybook y contrast en verde.
- [ ] **Step 4: Commit.** Mensaje: `feat(web): color chart bars like their calendar cells`.
