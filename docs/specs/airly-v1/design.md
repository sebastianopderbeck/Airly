# Airly v1: diseño

> Spec-Driven Development. Implementa [`requirements.md`](./requirements.md). Sigue `tasks.md`.
> Fecha: 2026-11-26. Estado: aprobado (2026-11-26).
> Mockups de referencia (locales, fuera de git): `.superpowers/brainstorm/*/content/` (`vista-mensual-layout.html`, `estilo-visual.html`, `animaciones.html`). La demo de `animaciones.html` es la referencia visual y de movimiento de v1.

## 1. Intención

Una herramienta personal para encontrar vuelos baratos de solo ida, mirando un mes entero de una vez, estilo Skyscanner, pero con los dos filtros que le importan al usuario (directo / hasta 1 escala y valija facturada incluida) y un link directo a dónde comprar cada vuelo. Corre en su computadora y la usa solo él. Además del resultado, el usuario quiere un Design System propio de buscador de vuelos y una interfaz animada.

### Objetivos
- Ver el mes completo de una ruta con el precio mínimo por día y detectar el día más barato de un vistazo.
- Que los filtros respondan al instante, sin nuevas consultas.
- Llegar en un clic a la página del vuelo con los proveedores que lo venden.
- Un Design System coherente (claro y oscuro) y las 7 animaciones elegidas.
- Costo cero: solo fuentes de datos gratuitas.

### No objetivos (v1)
Ver la lista "Fuera de alcance" en requisitos.

### Anti-objetivos (aunque funcione, sería un fracaso si…)
- …la valija estimada se presenta como un hecho. Siempre se ve "est.".
- …la búsqueda deja al usuario esperando sin respuesta visual, o un fallo en un día rompe todo el mes.
- …la app consulta a Google más de lo necesario y termina bloqueando la IP del usuario.
- …las animaciones hacen lenta la interacción: los filtros y el cambio de vista tienen que sentirse instantáneos.

## 2. Restricciones

- **Datos gratis.** En 2026 las APIs grandes están cerradas a proyectos nuevos: Skyscanner exige más de 100K usuarios mensuales, Kiwi Tequila no acepta registros y Amadeus Self-Service se apagó el 17/07/2026. La fuente elegida es Google Flights a través de [`fli`](https://github.com/punitarani/fli) (paquete PyPI `flights`, v0.11.x). Es no oficial y lee la página pública de Google Flights.
- **Limitaciones de `fli`** (según su README, desde 2026-08):
  - Una consulta de página por fecha. Un mes son unas 30 consultas, unos segundos en total.
  - El filtro `bags` no está soportado. Por eso la valija se estima (R5).
  - `get_booking_options` no está disponible. Los deep links por vuelo (`tfs`) se arman sin conexión y funcionan. Por eso el link va a Google Flights y no directo al proveedor (R4.3).
  - Devuelve unas 20 a 45 opciones por fecha.
  - Google puede responder con verificación anti-bots. Desde una IP residencial es menos probable que desde la nube, y por eso todo corre local (R10.1).
- **Las reglas globales del usuario aplican a todo el frontend:** componentes funcionales con destructuring en la firma, TypeScript sin `any` e interfaces para props, hooks propios cuando la lógica pasa las 15 líneas, `useMemo` y `useCallback` donde corresponda, nada de índices como `key`, early returns para carga y error, CSS Modules + `clsx`, capa de datos separada en `domain/` (TS puro, sin React, con un spec junto a cada módulo) y sin comentarios en el código.
- **Git:** no se hacen commits sin pedido explícito. Cuando se pidan, commits atómicos y sin atribución a Claude.

## 3. Enfoques considerados

| | Enfoque | A favor | En contra |
|---|---|---|---|
| **A (elegido)** | React + TS (Vite) para la pantalla y un servidor chico en Python (FastAPI + `fli`), todo local | Datos de Google Flights gratis con una librería mantenida (`flights` 0.11.1 salió el 2026-11-25). Animaciones y Design System sin límites. | Dos lenguajes; hay que tener Node y Python. Se mitiga con un solo comando para arrancar todo. |
| B | Todo TypeScript (Next.js) | Un solo lenguaje | El port `fli-js` no está publicado en npm (404). Quedaba Travelpayouts (precios cacheados de terceros, días vacíos en rutas desde Argentina, link a Aviasales) o mantener a mano la lectura de Google Flights. |
| C | Todo Python (Streamlit, NiceGUI) | Lo más rápido de armar | No permite las animaciones elegidas (celda que se transforma en barra, revelado circular) ni un Design System propio. Va contra lo que se pidió. |

El usuario eligió **A**.

## 4. Arquitectura

```
┌───────────────────────────── tu Mac ─────────────────────────────┐
│                                                                  │
│  web/ (Vite, :5173)                       api/ (FastAPI, :8787)  │
│  React + TS + Motion                      Python 3.12+ + fli     │
│  ┌───────────────┐   /api/* (proxy Vite)  ┌──────────────────┐   │
│  │ features/     │ ─────────────────────▶ │ routes           │   │
│  │ design-system/│                        │ providers/       │──────▶ google.com/travel/flights
│  │ domain/ (TS)  │ ◀───────────────────── │   google_flights │   │
│  └───────────────┘   JSON: vuelos del mes │ cache (SQLite)   │   │
│                                           │ fx (dolarapi)    │──────▶ dolarapi.com
│                                           │ places           │   │
│                                           └──────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

Reparto de responsabilidades:

- **`api/`** trae los datos crudos y los normaliza. No aplica filtros de negocio, salvo el corte de 2 o más escalas.
- **`web/src/domain/`** concentra toda la lógica de negocio: filtros, precio mínimo por día, niveles barato/medio/caro, valija estimada, conversión de moneda y armado de textos.
- **Los componentes solo muestran.** Por eso cambiar un filtro es un cálculo local e instantáneo (R3.4).

### Estructura del repo

```
Airly/
├─ package.json            scripts raíz: dev (web + api en paralelo), test, lint
├─ web/                    Vite + React + TS
│  └─ src/
│     ├─ app/              App, providers (QueryClient, MotionConfig, tema)
│     ├─ api/              cliente HTTP tipado + tipos del contrato
│     ├─ domain/           TS puro + *.spec.ts (un archivo por concepto)
│     ├─ design-system/    tokens.css, componentes base, stories
│     └─ features/
│        ├─ search/        barra de búsqueda, combobox de lugares, borrador de la búsqueda
│        ├─ welcome/       bienvenida sin destino: animación, destinos sugeridos, pasos
│        └─ month-view/    calendario, gráfico, panel del día, filtros
├─ api/                    proyecto uv
│  ├─ airly_api/
│  │  ├─ main.py           FastAPI app y rutas
│  │  ├─ models.py         modelos Pydantic del contrato
│  │  ├─ providers/        base.py (Protocol FlightProvider), google_flights.py (fli)
│  │  ├─ cache.py          SQLite con TTL
│  │  ├─ fx.py             cotización dólar tarjeta
│  │  └─ places.py         ciudades y aeropuertos, país de cada aeropuerto
│  └─ tests/
└─ docs/specs/airly-v1/    requirements.md, design.md, tasks.md
```

- **Arranque:** `npm run dev` levanta los dos procesos con `concurrently`. La primera vez, `npm run setup` instala dependencias de los dos lados (`npm install` en `web/` y `uv sync` en `api/`). Se usa npm porque viene con Node; no hace falta instalar pnpm.
- **`.gitignore`:** el actual es de Rust. Se reemplaza por uno para Node + Python + `.superpowers/`.

## 5. Backend (`api/`)

### Contrato HTTP

**`GET /api/month`**: vuelos de un mes (R1, R2, R9)

| Parámetro | Ejemplo | Notas |
|---|---|---|
| `origin` | `BUE` | código de lugar: ciudad (todos sus aeropuertos) o aeropuerto IATA |
| `destination` | `MAD` | código de lugar |
| `month` | `2027-03` | `YYYY-MM`, dentro de [mes actual, +11] |
| `refresh` | `true` | opcional; ignora la caché |

El servidor resuelve cada código con `places.py`. Un código desconocido devuelve `422 {"code":"UNKNOWN_PLACE"}`.

Respuesta `200`:

```json
{
  "origin": { "type": "city", "code": "BUE", "name": "Buenos Aires", "airports": ["EZE", "AEP"], "country": "AR" },
  "destination": { "type": "city", "code": "MAD", "name": "Madrid", "airports": ["MAD"], "country": "ES" },
  "stale": false,
  "month": "2027-03",
  "currency": "USD",
  "days": [
    {
      "date": "2027-03-06",
      "status": "ok",
      "fetchedAt": "2026-11-26T18:02:11Z",
      "flights": [
        {
          "id": "2027-03-06|LA8064|LA704",
          "price": 520,
          "durationMinutes": 1160,
          "stops": 1,
          "selfTransfer": false,
          "departure": { "airport": "EZE", "country": "AR", "at": "2027-03-06T06:10:00" },
          "arrival": { "airport": "MAD", "country": "ES", "at": "2027-03-07T06:30:00" },
          "legs": [
            { "airline": { "code": "LA", "name": "LATAM" }, "flightNumber": "8064", "from": "EZE", "to": "GRU", "departAt": "…", "arriveAt": "…" },
            { "airline": { "code": "LA", "name": "LATAM" }, "flightNumber": "704", "from": "GRU", "to": "MAD", "departAt": "…", "arriveAt": "…" }
          ],
          "layovers": [{ "airport": "GRU", "durationMinutes": 135 }],
          "bookingUrl": "https://www.google.com/travel/flights/booking?tfs=…"
        }
      ]
    },
    { "date": "2027-03-07", "status": "empty", "fetchedAt": "…", "flights": [] },
    { "date": "2027-03-08", "status": "error", "fetchedAt": null, "flights": [], "error": "timeout" },
    { "date": "2026-11-25", "status": "past", "fetchedAt": null, "flights": [] }
  ]
}
```

- `status` puede ser `ok`, `empty` (sin vuelos), `error` (falló ese día; R2.6) o `past` (día pasado, no se consulta; R1.5).
- Precios por 1 adulto, en USD, tal como los informa Google Flights. Los horarios van en hora local de cada aeropuerto, sin zona, igual que en `fli`.

**Errores:**
- `503 {"code":"PROVIDER_BLOCKED"}` si Google pide verificación en todos los días consultados (R9.1). Si hay datos en caché, se devuelven igual con `200` y `"stale": true`.
- `422` si hay parámetros inválidos.

**`GET /api/places?q=bue`**: autocompletado (R1.1, R1.2)
- Devuelve ciudades con todos sus aeropuertos (por ejemplo `{ "type":"city", "code":"BUE", "name":"Buenos Aires", "airports":["EZE","AEP"], "country":"AR" }`) y aeropuertos sueltos.
- **Fuente:** el enum `Airport` de `fli` para nombres e IATA, más un dataset con el país de cada aeropuerto (por ejemplo el paquete `airportsdata`). Las ciudades con varios aeropuertos salen de una tabla chica en `places.py` (BUE, SAO, RIO, NYC, LON, PAR, MIL, ROM, TYO, CHI, WAS, MOW, STO, etc.).

**`GET /api/fx/usd-ars`**: cotizaciones (R6)
- Devuelve `{ "tarjeta": { "rate": 1550.0, "updatedAt": "…" }, "oficial": { "rate": 1190.0, "updatedAt": "…" } }` a partir de `https://dolarapi.com/v1/dolares/tarjeta` y `https://dolarapi.com/v1/dolares/oficial` (usa el valor `venta`), cacheado 1 h.
- Si falla, `503`. La pantalla deshabilita el botón $ (R6.4).
- Los vuelos de cabotaje usan `oficial` y los internacionales `tarjeta`, porque el cabotaje se vende en pesos sin la percepción del 30 % (R6.2).

### Proveedor de vuelos

- `providers/base.py` define un `Protocol` `FlightProvider` con `search_day(origins, destinations, date) -> list[Flight]`. Hoy solo existe `GoogleFlightsProvider` (con `fli`). Una fuente nueva (Travelpayouts, Duffel) se suma sin tocar rutas ni pantalla.
- `GoogleFlightsProvider` usa `SearchFlights` con:
  - `MaxStops.ONE_STOP_OR_FEWER`;
  - `SeatType.ECONOMY`, 1 adulto, `SortBy.CHEAPEST`;
  - `currency="USD"`, `language="es-419"`, `country="AR"`.
- **Una sola consulta por día cubre los dos filtros de escalas.** Lo verificamos el 2026-11-26 con `flights` 0.11.1: EZE/AEP → MAD el 2027-03-06 dio 10 itinerarios (6 directos y 4 con 1 escala), y una consulta solo `NON_STOP` devolvió los mismos 6 directos con el mismo mínimo (US$ 1052). Si en algún día el resultado llega al tope de `fli` (unas 45 filas) sin ningún directo, se registra en el log para revisar. No se agrega una segunda consulta.
- Siempre se descartan los vuelos con 2 o más escalas (R3.2).
- Para el `bookingUrl` se usa `SearchFlights.build_flight_booking_url(...)` de `fli`, que arma `https://www.google.com/travel/flights/booking?tfs=…` para ese itinerario. Si falla, se usa como respaldo la búsqueda de esa ruta y fecha.
- Campos de `FlightResult` que se mapean al contrato: `price`, `currency`, `duration`, `stops`, `layovers`, `self_transfer`; y de cada tramo `airline`, `operating_airline`, `flight_number`, `departure_airport`, `arrival_airport`, `departure_datetime`, `arrival_datetime`.
- `self_transfer` pasa al contrato como `selfTransfer`. La fila del vuelo lo muestra con una etiqueta "Autotransferencia", porque implica pasajes separados y volver a despachar la valija.

### Consulta del mes

1. Calcular las fechas del mes y marcar como `past` las anteriores a hoy.
2. Para cada fecha restante, mirar la caché (clave: origen, destino y fecha, TTL 6 h; R9.2). `refresh=true` la ignora.
3. Consultar las fechas faltantes con concurrencia acotada (4 workers de arranque), respetando el límite de `fli` y sus reintentos.
4. Guardar en caché cada día `ok` o `empty`. Los `error` no se guardan.
5. Si todas las fechas consultadas dieron verificación anti-bots, responder `PROVIDER_BLOCKED` y servir lo que haya en caché.

**Caché:** SQLite en `api/.data/airly.db`, fuera de git. Una tabla `day_results(key, payload_json, fetched_at)`.

La respuesta llega completa, no por partes. La animación de búsqueda cubre la espera. Mandar los días a medida que llegan (streaming) queda como mejora futura. Como cada día del contrato es independiente y la caché es por día, pasar a streaming (por ejemplo NDJSON, un día por línea) cambia solo cómo viaja la respuesta. La forma de cada día no cambia.

## 6. Frontend (`web/`)

### Stack
- React 19 + TypeScript estricto + Vite.
- TanStack Query para datos del servidor: caché en memoria y estados de carga y error.
- Motion (`motion/react`) para animaciones.
- CSS Modules + `clsx`.
- Vitest + Testing Library; Storybook para el Design System.
- Versiones: las estables vigentes al implementar.

### Estado
- **En la URL** (`?from=BUE&to=MAD&month=2027-03&stops=upToOne&bag=0&view=calendar&cur=USD&day=2027-03-06`): búsqueda, filtros, vista, moneda y día. Permite usar Atrás/Adelante y guardar favoritos en el navegador.
- **En `localStorage`:** solo el tema (R7.2).
- **Borrador de la búsqueda (en `App`):** origen, destino y mes que el usuario eligió en la barra pero todavía no buscó. Lo guarda `useSearchDraft` y lo arma `searchDraft.ts`. La barra de búsqueda solo lo muestra y lo cambia. "Buscar" y un chip de la bienvenida buscan con el mismo borrador: el chip usa el origen y el mes del borrador y su propio destino (R2.9). Cuando cambia la búsqueda confirmada (Buscar, chip, flechas del mes, Atrás/Adelante), el borrador vuelve a la búsqueda de la URL.
- Al cargar un mes sin `day` en la URL, se elige el día más barato (R4.5).

### Capa de datos (`src/domain/`), TS puro con `*.spec.ts` al lado

| Módulo | Qué contiene |
|---|---|
| `stopsFilter.ts` | `StopsFilter = 'direct' \| 'upToOne'`, valor por defecto y predicado por vuelo |
| `baggagePolicy.ts` | Tabla `Map<AirlineCode, Record<RouteScope, BaggageStatus>>` con fuente y fecha de verificación por fila; `RouteScope = 'domestic' \| 'regional' \| 'intercontinental'` |
| `routeScope.ts` | Tipo de vuelo a partir de países y continentes de origen y destino |
| `baggageEstimate.ts` | Estado de valija de la tarifa más barata (`included` / `notIncluded` / `unknown`) según la política de la aerolínea del primer tramo, igual que `bagCost` (R5.4); cuando no se conoce el costo, decide entre el ícono "no incluida" y "sin dato" (R5.5), con el filtro apagado y en la sección "Sin dato de valija" |
| `bagFees.ts` | Tabla `Map<AirlineCode, { byScope: Partial<Record<RouteScope, { usd; isMinimum }>>; perLeg?; source; checkedAt }>` con lo que cobra cada aerolínea por la primera valija, en US$ (R5.1). `isMinimum` marca las tarifas que la página publica como "desde"; `perLeg` marca a las aerolíneas que cobran por tramo (hoy solo AR). `genericFeeFor(scope)` = mediana de las tarifas conocidas de ese tipo de vuelo, mínimos incluidos, o `null` si no hay ninguna (R5.3) |
| `bagCost.ts` | Costo de la valija de un vuelo: `{ kind: 'included' }`, `{ kind: 'fee', usd, isMinimum }`, `{ kind: 'generic', usd }` (mediana de las tarifas conocidas del tipo de vuelo, R5.3, nunca mínimo) o `{ kind: 'unknown' }`, con la aerolínea del primer tramo y el tipo de vuelo del itinerario (R5.2, R5.4). Si esa aerolínea cobra por tramo, la tarifa se multiplica por la cantidad de tramos que vuela (R5.1) |
| `bagIndicator.ts` | Cómo se muestra la valija de cada vuelo (R5.5): caso (`included`, `fee`, `generic`, `notIncluded`, `unknown`), las dos líneas del tooltip, que también forman el nombre accesible (con "desde" y "Tarifa mínima publicada…" si la tarifa es un mínimo), color y marca del ícono, y la leyenda del panel |
| `flightRowView.ts` | Fila de cada vuelo del panel: precio formateado (con valija si el filtro está prendido) y su `bagIndicator`. `unpricedRowView` arma las filas de "Sin dato de valija" con la tarifa sin valija y el estado real de la política (R5.3) |
| `flightPrice.ts` | Precio a mostrar de un vuelo: tarifa + valija si el filtro está prendido, convertido a la moneda elegida; `null` si con el filtro prendido no se conoce el costo de la valija (R3.3, R5.3, R5.6) |
| `flightFilters.ts` | Filtros `{ stops, withBag }`; `matchesFilters` aplica solo las escalas (la valija ya no filtra, cambia el precio) |
| `fairness.ts` | Vuelos de referencia (R4.6, R2.10): `fairestFlight`, `cheapestFlight`, `fastestFlight` del día, `orderDayFlights` (más justo → más barato → más rápido → resto) y `monthFairestDate` (día del vuelo más justo del mes: candidatos son el más justo de cada día, puntuados con los rangos de todo el mes). El puntaje es exacto, `(precio − mín) · rangoDuración + (duración − mín) · rangoPrecio`, equivalente a la suma normalizada pero sin errores de coma flotante |
| `monthPrices.ts` | Precio mínimo por día con filtros, día más barato y estado por día (`ok`, `none`, `error`, `past`). Recibe `toPrice: (flight) => number \| null`; los vuelos con precio `null` quedan en `unpricedFlights` y no cuentan para el mínimo |
| `priceLevel.ts` | Terciles del mes y nivel `low`/`mid`/`high` por precio (R2.2) |
| `currency.ts` | Conversión USD→ARS: cotización `oficial` si el vuelo es de cabotaje y `tarjeta` si no; formato `es-AR` (`US$ 612`, `$ 948.600`). Devuelve montos enteros en las dos monedas, así celdas, eje, carteles y resumen coinciden aunque la valija tenga centavos. En pesos, los mínimos por día y los niveles se calculan sobre los valores ya convertidos |
| `flightText.ts` | Textos de horarios (`+1`), duración (`19h 20m`) y escalas (`1 escala · GRU`) |
| `chartScale.ts` | Eje de precios del gráfico (R2.3): mínimo, medio (redondeado) y máximo con su altura y su etiqueta compacta (`664`, `1,26k`, `950k`, `1,18M`; sin decimales debajo de mil). Descarta las marcas que repiten etiqueta |
| `chartText.ts` | Textos del gráfico (R2.3): cartel de la barra (`★ US$ 520`), tooltip (`US$ 1.261 · Domingo 13 de diciembre`) y resumen (`Mín … · Promedio … · Máx …`) |
| `monthStats.ts` | Mínimo, promedio redondeado y máximo de los días con precio, para el resumen del gráfico |
| `splitFlap.ts` | Tablero de partidas (R8.1): alfabeto, giros por solapa, demoras escalonadas, ciclo de 2,8 s y armado de las solapas de origen y destino |
| `suggestedDestinations.ts` | Destinos sugeridos de la bienvenida (R2.9), `suggestionsFor(origen)` sin el origen y `SUGGESTION_CYCLE_MS` (4 s por destino), que usan el ciclo de chips y la animación |
| `welcomeCopy.ts` | Título, texto y pasos de la bienvenida (R2.9) |
| `searchDraft.ts` | Borrador de la búsqueda: resuelve origen, destino y mes entre lo elegido y lo confirmado, descarta lo elegido para otra búsqueda y arma el pedido (`null` sin destino o con destino igual al origen) |
| `monthRange.ts` | Meses permitidos (actual a +11), navegación y semanas que empiezan en lunes |

> **Cambio 2026-11-26 ("Precio con valija"):** el filtro de valija dejó de filtrar vuelos y pasó a sumar el costo estimado de la primera valija (R3.3, R5). En la primera investigación, todas las aerolíneas confirmadas resultaron no incluir valija en su tarifa más barata, así que el filtro anterior dejaba el mes vacío. Nuevos módulos: `bagFees.ts`, `bagCost.ts`, `flightPrice.ts`. El chip pasa a llamarse "🧳 Precio con valija" y el panel suma una sección "Sin dato de valija".

La primera versión de la tabla de `baggagePolicy.ts` cubre las aerolíneas frecuentes desde Argentina: AR, LA, FO, JA, H2, G3, AD, AV, CM, IB, UX, AF, KL, LH, AZ, TK, EK, QR, ET, AA, UA, DL, AM y BA. Cada fila se completa con la página de tarifas de la aerolínea, para su tarifa más barata, con URL y fecha. Lo que no se pueda confirmar queda `unknown`.

### Componentes de la vista mensual (`features/month-view/`)
- `MonthView`: arma la pantalla. Solo hace layout y conexión.
- `FiltersBar`: chips de escalas y valija.
- `ViewSwitch`: Calendario / Gráfico.
- `MonthNavigator`: flechas y nombre del mes.
- `PriceStage`: contenedor donde viven los días. Cada `DayPrice` es un único elemento con `layout` de Motion, que en un modo se ubica como celda de grilla y en el otro como barra. Así la transformación de R8.3 sale gratis y no se duplica el árbol.
- `DayPanel` y `FlightRow`: el detalle del día y cada vuelo como fila clickeable: un link estirado sobre el texto de la aerolínea cubre toda la fila (`target="_blank"`, `rel="noopener noreferrer"`) con nombre accesible "<aerolíneas>, <precio>, abre Google Flights en otra pestaña"; el ícono de valija queda por encima del overlay.
- `BagIndicator`, `BagIcon` y `BagLegend`: el ícono de valija junto a la aerolínea, con su tooltip, y la leyenda al pie del panel (R5.5).
- En modo gráfico, `PriceStage` dibuja el eje de precios con líneas guía y el resumen debajo, y cada `DayPrice` muestra el cartel del día más barato o elegido (oculto al lector de pantalla, que ya lee el precio en el nombre del botón) y un tooltip con precio y día (R2.3).
- `FreshnessNote`: "Precios de hace 2 h · Actualizar" (R2.8).
- Hooks: `useMonthFlights` (query), `useSearchState` (URL), `useSearchDraft` (borrador de la barra), `useFx` y `useTheme`.

### Bienvenida (`features/welcome/`)
- `Welcome`: se muestra en lugar del calendario cuando no hay destino (R2.9). Título, texto, chips de destinos sugeridos (botones comunes, sin `aria-pressed`) y tres pasos. Un chip busca ese destino con el origen y el mes del borrador.
- `RouteDrawAnimation`: el avión traza la ruta en arco y cae el pin con el nombre del destino. Es decorativa (`aria-hidden`). La ruta y el período salen de TS y llegan al CSS como `--route-path` y `--route-cycle`, así el dibujo, el vuelo del avión y la rotación de chips usan los mismos valores.
- `useSuggestionCycle`: cambia de destino cada `SUGGESTION_CYCLE_MS`. Con movimiento reducido queda en el primero y no programa timers.

### Accesibilidad (R10.4)
- El calendario usa `role="grid"`, flechas para moverse, Enter para elegir y foco visible.
- El gráfico expone los mismos botones con `aria-label` ("Sábado 6 de marzo, US$ 520, el más barato").
- Una región `aria-live` anuncia "Buscando…" y "Listo: el día más barato es…".

## 7. Design System

### Tokens (`design-system/tokens.css`)

Variables CSS con dos niveles:
- **Primitivos:** espaciado, radios, tipografía y movimiento. Los colores son solo semánticos.
- **Semánticos:** cambian según `[data-theme="light" | "dark"]` en `<html>`. Los componentes solo usan los semánticos.

| Token semántico | Índigo claro | Índigo oscuro |
|---|---|---|
| `--color-bg` | `#F5F4FF` | `#0E0C1D` |
| `--color-surface` | `#FFFFFF` | `#17142D` |
| `--color-text` | `#17143A` | `#ECEAFB` |
| `--color-text-muted` | `#5A5880` | `#9C98C2` |
| `--color-border` | `#E4E1F7` | `#2A2650` |
| `--color-primary` | `#5B4CF5` | `#A99BFF` |
| `--color-on-primary` | `#FFFFFF` | `#120F2B` |
| `--color-price-low` / `-bg` | `#067A4B` / `#E3F8EE` | `#3DDC97` / `rgba(61,220,151,.12)` |
| `--color-price-mid` / `-bg` | `#9A5B00` / `#FFF4DD` | `#FFC555` / `rgba(255,176,32,.10)` |
| `--color-price-high` / `-bg` | `#C2281D` / `#FFE9E7` | `#FF7A7A` / `rgba(255,92,92,.10)` |
| `--color-highlight-fast` / `-bg` (chip "⚡ Más rápido") | `#0B6B78` / `#DCF4F7` | `#5FD6E4` / `rgba(95,214,228,.12)` |
| `--shadow-card` | `0 4px 14px rgba(91,76,245,.10)` | `none` |
| `--ring-selected` | `0 0 0 2px rgba(91,76,245,.35)` | `0 0 14px rgba(169,155,255,.45), 0 0 0 1px #A99BFF` |

> **Cambio 2026-11-26 (barras con los colores del calendario, R2.3):** cada barra se rellena con el `-bg` de su celda y lleva un borde de 2 px en el color de precio de la celda (`--color-price-*`), para que se vea sobre la superficie blanca y el morph celda a barra conserve el color. Los tokens `-bar` se eliminaron. El contraste del borde sobre `--color-surface` (mínimo 3:1) lo verifica `npm run contrast`.

> **Cambio 2026-11-26 (paleta Índigo):** el usuario eligió la opción A del mockup de paletas, que reemplaza a Cielo / Pista nocturna. Los colores de precio no cambian. Si el chequeo de contraste lo exige, los valores se ajustan lo mínimo posible.

Los valores pasaron el chequeo de contraste AA (`npm --prefix web run contrast`) sin ajustes.

Otros tokens:
- **Tipografía:** Plus Jakarta Sans (400–800) en los dos temas. Escala 11/12/14/16/20/24/32. Precios con `font-variant-numeric: tabular-nums`.
- **Espaciado:** base 4 px (`--space-1` … `--space-8`).
- **Radios:** `--radius-sm` 6, `--radius-md` 10, `--radius-lg` 14, `--radius-pill` 999.
- **Movimiento:**
  - duraciones `--motion-fast` 150 ms, `--motion-base` 250 ms, `--motion-slow` 400 ms, `--motion-morph` 600 ms;
  - curva estándar `cubic-bezier(.2,.8,.2,1)`;
  - escalonado de celdas 45 ms por diagonal, de barras 12 ms por día, de filas del panel 70 ms.

### Componentes base (`design-system/`), cada uno con stories en los dos temas
- **Controles:** `Button` (primary, secondary, ghost, icon), `SegmentedControl` (con indicador que se desliza; lo usan Calendario/Gráfico y US$/$), `ToggleChip`, `ThemeToggle`, `CurrencyToggle`.
- **Información:** `Badge` (Autotransferencia), `Price`, `EmptyState`.
- **Contenedores y campos:** `Card`, `Field`, `PlaceCombobox`.
- **Carga:** `Skeleton`, `DepartureBoard` (tablero de partidas: solapas que giran letras al azar y se asientan en los códigos de la búsqueda, una tras otra, y repiten cada 2,8 s; `role="status"` con el texto "Buscando en todos los proveedores…" y solapas `aria-hidden`; con movimiento reducido muestra los códigos fijos y no programa timers).
- **Ayuda contextual:** `Tooltip` (se muestra al pasar el mouse o enfocar; Escape lo cierra). Por defecto describe al disparador con `aria-describedby`. Con `describesTrigger={false}` no lo hace, para cuando el nombre accesible del disparador ya dice lo mismo que el tooltip. Lo usa `BagIndicator` (feature): ícono SVG de valija con cinco variantes de color y marca (R5.5). Como su `aria-label` ya repite las dos líneas, no agrega la descripción y el lector de pantalla no lee el texto dos veces. *(Agregado 2026-11-26.)* Con `disabled` no se abre. Las barras del gráfico (`DayPrice`) también lo usan con `describesTrigger={false}`, porque el nombre del botón ya dice día y precio, y con `disabled` en modo calendario o en días sin precio (R2.3).

### Animaciones (R8)

| ID | Implementación |
|---|---|
| R8.1 | `DepartureBoard` con `useSplitFlap` (timers que cambian una letra por vez, según `splitFlap.ts`) y un giro CSS por solapa; `Skeleton` con shimmer CSS en cada día |
| R8.2 | `variants` de Motion con retardo por diagonal (`(columna + fila) × 45 ms`); conteo con `animate()` de Motion desde el 60 % del valor |
| R8.3 | `layout` de Motion sobre cada `DayPrice` (posición y tamaño), con escalonado de 12 ms; número y precio se desvanecen en modo gráfico |
| R8.4 | `AnimatePresence` con clave por día; `x: 18 → 0`; filas con `staggerChildren` |
| R8.5 | `AnimatePresence` con `custom={dirección}`; entra desde ±36 px |
| R8.6 | Conteo del valor anterior al nuevo; altura de barras con `layout`; opacidad en días sin vuelos |
| R8.7 | `document.startViewTransition` con `clip-path: circle()` desde el centro del botón; sin soporte, transición de colores de 300 ms |
| R8.8 | `<MotionConfig reducedMotion="user">` y `@media (prefers-reduced-motion: reduce)` para el CSS |

Regla: ninguna animación bloquea la interacción. Un clic durante una animación toma el estado nuevo de inmediato.

## 8. Pruebas

- **`domain/`:** spec por módulo con Vitest (filtros, mínimos, terciles, valija con tramos mixtos y aerolínea desconocida, moneda, textos, rango de meses).
- **Componentes:** con Testing Library:
  - cambiar un filtro actualiza precios y panel sin nueva consulta;
  - elegir un día muestra sus vuelos;
  - cambiar de vista mantiene el día;
  - US$/$ convierte;
  - estado vacío y día con error;
  - navegación con teclado.
- **API:** pytest con `fli` simulado y respuestas grabadas: armado del mes, caché y TTL, `past`, día con error, bloqueo, descarte de 2+ escalas, mapeo a `Flight`.
- **Prueba real opcional** (marcada, no corre por defecto): una fecha contra Google Flights, para detectar a tiempo si `fli` se rompió.
- **Verificación manual en el navegador** de las 7 animaciones y de los dos temas antes de dar por terminado.

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Google cambia la página o bloquea y `fli` deja de funcionar | Caché de 6 h; mensaje claro (R9.1); actualizar `fli`; el `Protocol` permite sumar Travelpayouts como respaldo |
| La valija estimada es incorrecta | Siempre "est."; tabla con fuente y fecha por fila; `unknown` por defecto |
| El precio cambia al entrar a Google Flights o al proveedor | "Precios de hace X h" y botón Actualizar |
| La conversión a pesos no coincide con lo que se termina pagando | Oficial para cabotaje y tarjeta para internacional; mostrar cotización y fecha (R6.3) |
| Un día con muchos resultados deja afuera algún directo | Verificado que no pasa en EZE→MAD; queda en el log si un día llega al tope sin directos |

## 10. Decisiones del builder (propuestas sin confirmar con el usuario)

Estas decisiones las tomó quien diseña. El usuario puede revisarlas:

- Ciudad = todos sus aeropuertos, y Buenos Aires como origen por defecto.
- Rango de meses: actual a +11.
- Caché de 6 h; cotización cacheada 1 h; 4 workers.
- Estado en la URL; tema en `localStorage`.
- Una sola tipografía para los dos temas.
- "Sin dato" de valija se excluye del filtro.
- Pesos: oficial para cabotaje y tarjeta para internacional.
- Una consulta por día con `ONE_STOP_OR_FEWER` para los dos filtros de escalas.
- Vuelos con autotransferencia se muestran con su etiqueta, no se ocultan.
- Respuesta del mes completa, sin streaming, con el contrato listo para pasar a streaming.
- Día más barato elegido al cargar.
- Puertos 5173 (web) y 8787 (api).

## 11. Queda a criterio de quien implementa

- API exacta de cada componente y nombres de archivos dentro de cada carpeta.
- Dataset de países de aeropuertos y lista de ciudades multi-aeropuerto.
- Mapeo exacto de los campos de `fli` al contrato.
- Configuración de lint y formato.
- Ajuste fino de concurrencia y reintentos.
- Contenido de la tabla de valija, con sus fuentes.
