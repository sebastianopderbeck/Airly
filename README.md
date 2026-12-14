# Airly

Find the cheapest day of the month to fly one way between two cities.

![Airly with a sample search](docs/screenshot.png)

## Overview

Airly is a personal tool that shows, for a one-way route and a month, the lowest flight price of every day, so you can spot the cheapest day at a glance. It runs entirely on your computer: a React web app (`web/`) and a small Python API (`api/`) that reads Google Flights through [`fli`](https://github.com/punitarani/fli) (published on PyPI as `flights`).

It is built for a single user on a desktop browser. The interface is in Spanish (Argentina) and prices can be shown in US dollars or Argentine pesos. UI labels quoted below are kept in Spanish, as they appear in the app.

The specification (in Spanish) lives in [`docs/specs/airly-v1/`](docs/specs/airly-v1/): `requirements.md`, `design.md` and `tasks.md`.

## Features

- **Welcome screen.** With no destination, the calendar is replaced by "¿A dónde querés volar?" ("Where do you want to fly?"): a plane draws an arc-shaped route and a pin drops on a suggested destination, which changes every 4 seconds and highlights its chip. The chips (Madrid, Miami, Río de Janeiro, Santiago, Nueva York, Roma, Bariloche and Cancún, minus the current origin) search that destination with the origin and month currently chosen in the search bar, even if you have not pressed **Buscar** (Search) yet. With "Reduce motion" enabled, the route stays drawn and the destination does not change.
- **Search.** The origin and destination fields autocomplete metro-area codes (`BUE`, `SAO`, `RIO`, `NYC`, `CHI`, `WAS`, `LON`, `PAR`, `MIL`, `ROM`, `MOW`, `STO`, `TYO`), which search all of their airports at once, and individual airports. The origin defaults to `BUE` (Buenos Aires). While prices load, a split-flap departure board flips its letters until it shows the route codes (for example `BUE` and `MAD` with a plane between them) and the calendar days shimmer as loading placeholders.
- **Calendar and chart.** The calendar shows each day's lowest price, color-coded, with a ★ on the cheapest day. The day with the fairest flight of the month gets a dotted border and a ⚖, and the ⚖ also appears above its bar in **Gráfico** (Chart). Below them sits the legend "★ día más barato · ⚖ día con el vuelo más justo" ("cheapest day · day with the fairest flight"). In **Gráfico**, each day is a bar in the same color as its calendar cell (soft fill and a border in the price color); on the left, an axis shows the month's minimum, midpoint and maximum (`664`, `1,26k`, `950k`, `1,18M`; numbers use the es-AR format, with a comma as the decimal separator) with guide lines; the cheapest day and the selected day carry a flag with their price; each bar shows its price and day in a tooltip on hover or focus; and below the chart sits the summary "Mín · Promedio · Máx" (min, average, max). All amounts are whole numbers, also when the bag is added.
- **Day panel.** Orders the day's flights: fairest, cheapest and fastest first, then the rest by price. Each of those three carries a chip: "⚖ Más justo" (fairest), "★ Más barato" (cheapest) and "⚡ Más rápido" (fastest); one flight can carry more than one chip. "Más justo" is the best balance between price and flight time: price and duration are scaled from 0 to 1 within the day, the lowest sum wins and, on a tie, the cheaper flight wins, then the faster one. The ⚖ in the calendar always matches that day's "⚖ Más justo" chip. The panel shows 10 flights at first and **Ver más (N)** reveals the rest. The whole row is a link to Google Flights, and the bag icon opens its tooltip without following the link.
- **Filters.** **Directo** (nonstop) or **Hasta 1 escala** (up to one stop, the default), and **Precio con valija** (price with a checked bag). Filters are computed in the browser and apply instantly.
- **Currency.** **US$** / **$** switches between dollars and pesos and shows the exchange rate used. If the rate cannot be fetched, **$** is disabled.
- **Theme.** The ☾ / ☀ button switches between light and dark themes with an expanding circle. The first visit follows the system preference; after that the choice is stored in `localStorage` (`airly.theme`).
- **Month navigation.** Arrows move between the current month and the next 11 months; the new month slides in from the side you clicked.
- **Shareable URLs.** The whole search lives in the URL (see [URL parameters](#url-parameters)), so browser Back and Forward restore previous searches.
- **Keyboard.** Tab enters the selected day, arrow keys move between days (Home and End jump to the first and last available day) and Enter selects.
- **Price freshness.** Each month shows how old its prices are (for example "Precios de hace 12 min") and an **Actualizar** (Refresh) button.

## Tech stack

| Area | Tools |
| --- | --- |
| Web | React 19, TypeScript (strict), Vite, TanStack Query 5, Motion, CSS Modules + `clsx`, Storybook 10 |
| Web tests and lint | Vitest + Testing Library (jsdom), oxlint |
| API | Python 3.12+, FastAPI + Uvicorn, `fli` (`flights>=0.11.1,<0.12`), `airportsdata`, `httpx`, SQLite |
| API tests and lint | pytest, ruff |
| Tooling | npm for the web, [uv](https://docs.astral.sh/uv/) for the API, `concurrently` to run both |
| External data | Google Flights (through `fli`), [DolarApi](https://dolarapi.com) for USD/ARS rates |

## Project structure

```text
.
├── api/                      Python API (FastAPI)
│   ├── airly_api/
│   │   ├── main.py           App factory and routes
│   │   ├── month.py          Month search: per-day queries, cache, blocked-search fallback
│   │   ├── cache.py          SQLite cache of day results (6 h)
│   │   ├── fx.py             USD/ARS rates from DolarApi, cached in memory (1 h)
│   │   ├── places.py         Metro areas and airport search
│   │   ├── models.py         Pydantic response models (camelCase JSON)
│   │   └── providers/        Google Flights provider built on fli
│   ├── tests/                pytest suite (test_live.py is the only one that hits Google)
│   └── pyproject.toml        Dependencies, pytest and ruff config
├── web/                      React app (Vite)
│   ├── src/api/              HTTP client and API types
│   ├── src/app/              App shell, providers, URL state, theme
│   ├── src/design-system/    Reusable components, tokens.css, theme helpers
│   ├── src/domain/           Pure logic with specs: prices, fairness, baggage tables, currency, URL parsing
│   ├── src/features/         Screens: search, month-view, welcome
│   ├── src/hooks/            Shared hooks
│   ├── src/test/             Test setup, fixtures and API stub
│   ├── scripts/contrast.mjs  WCAG contrast check for the design tokens
│   ├── .storybook/           Storybook config with a light/dark theme switch
│   └── vite.config.ts        Dev server on port 5173, `/api` proxy, Vitest config
├── docs/specs/airly-v1/      Requirements, design and task plan (Spanish)
└── package.json              Root scripts that drive both apps
```

## Requirements

- macOS (the target platform), with a desktop screen 1024 px wide or more
- Node 22+ (with npm)
- Python 3.12+
- [uv](https://docs.astral.sh/uv/)
- Internet access: the API queries Google Flights and DolarApi

## Getting started

```bash
git clone <repo-url>
cd Airly
npm run setup
npm run dev
```

`npm run setup` installs everything needed (the root, `web/` and `api/`) and only has to run once. Then open <http://localhost:5173>. For example, Buenos Aires to Madrid in March 2027: <http://localhost:5173/?from=BUE&to=MAD&month=2027-03>. The month must be within the current month and the next 11 months; any other value falls back to the current month.

No environment variables, API keys or `.env` files are needed. Ports are fixed in the code:

| Service | URL | Defined in |
| --- | --- | --- |
| Web (Vite) | <http://localhost:5173> | `web/vite.config.ts` |
| API (Uvicorn) | <http://127.0.0.1:8787> | `dev` script in `package.json` |
| Storybook | <http://localhost:6006> | `storybook` script in `web/package.json` |

The web app proxies `/api` to the API on port 8787. FastAPI's interactive docs are available at <http://127.0.0.1:8787/docs> while the API runs.

### URL parameters

| Parameter | Values | Default |
| --- | --- | --- |
| `from` | Three-letter origin code (metro area or airport) | `BUE` |
| `to` | Three-letter destination code; without it, the welcome screen shows | none |
| `month` | `YYYY-MM`, from the current month to 11 months ahead | current month |
| `stops` | `direct` or `upToOne` | `upToOne` |
| `bag` | `1` adds the estimated checked bag to prices, `0` does not | `0` |
| `view` | `calendar` or `chart` | `calendar` |
| `cur` | `USD` or `ARS` | `USD` |
| `day` | Selected day, `YYYY-MM-DD`, inside `month` | none |

Changing the origin, destination or month adds a browser history entry; the other parameters replace the current one.

### API endpoints

| Endpoint | Description |
| --- | --- |
| `GET /api/health` | Returns `{"status": "ok"}`. |
| `GET /api/month?origin=&destination=&month=&refresh=` | Flights for every day of `month` (`YYYY-MM`). Each day has a status: `ok`, `empty`, `error` or `past`. `stale` is `true` when Google blocked some days or some failed days fall back to saved prices. `refresh=true` skips the cache. |
| `GET /api/places?q=` | Up to 8 metro areas and airports matching `q`. |
| `GET /api/fx/usd-ars` | Card (`tarjeta`) and official (`oficial`) USD/ARS selling rates. |

Errors return `{"code", "message"}`: `422 UNKNOWN_PLACE`, `422 INVALID_MONTH`, `503 PROVIDER_BLOCKED` and `503 FX_UNAVAILABLE`.

## Scripts

From the repo root:

| Command | Description |
| --- | --- |
| `npm run setup` | Installs the root dependencies (`concurrently`), `web/` (npm) and `api/` (`uv sync`). |
| `npm run dev` | Starts the API (port 8787, with auto-reload) and the web app (port 5173) together. |
| `npm test` | Runs the web tests (Vitest) and the API tests (pytest). Does not query Google. |
| `npm run lint` | Runs `oxlint` in `web/`, and `ruff check` and `ruff format --check` in `api/`. |

For the web app, from the root (or `npm run <script>` inside `web/`):

| Command | Description |
| --- | --- |
| `npm --prefix web run dev` | Starts only the Vite dev server; `/api` calls fail unless the API is running. |
| `npm --prefix web run build` | Type-checks and builds the web app into `web/dist/`. |
| `npm --prefix web run preview` | Serves the `web/dist/` build locally. |
| `npm --prefix web run test` | Runs Vitest in watch mode (`npm test` at the root runs it once). |
| `npm --prefix web run lint` | Runs `oxlint`. |
| `npm --prefix web run storybook` | Opens the design system at <http://localhost:6006>, with a toolbar switch between the light and dark themes. |
| `npm --prefix web run build-storybook` | Builds a static Storybook into `web/storybook-static/`. |
| `npm --prefix web run contrast` | Checks that the color pairs in `web/src/design-system/tokens.css` and the composite backgrounds used by components (active chips, badges, calendar cells) meet WCAG AA contrast in both themes: 4.5:1 for text (including the highlighted flight chips) and 3:1 for the bag icons and the chart bar borders. |
| `npx --prefix web tsc --noEmit -p web/tsconfig.app.json` | Type-checks without emitting files. |

For the API alone:

```bash
uv --directory api run uvicorn airly_api.main:app --reload --port 8787
```

## Testing

```bash
npm test
```

The web tests (`*.test.ts(x)` for components, hooks and the API client, `*.spec.ts` for pure logic, mostly in `web/src/domain/`) run in jsdom with animations turned off. The API tests use fake providers, a temporary SQLite file and fixed dates, so they need no network access.

To run a single test file:

- web: `npm --prefix web run test -- --run src/domain/currency.spec.ts`
- api: `uv --directory api run pytest tests/test_month.py -v`

### Live test against Google Flights

```bash
uv --directory api run pytest -m live -v
```

Searches a real date (Buenos Aires to Madrid, 90 days ahead) on Google Flights to catch early whether `fli` stopped working. It is marked `live` and does not run with `npm test`.

## Google Flights, caching and blocking

- `fli` reads the public Google Flights page. It is not an official API.
- A month is about 30 queries, one per day (4 at a time; past days are skipped), and takes about 10 seconds. Meanwhile the screen shows the departure board and the loading days.
- Each queried day is stored for 6 hours in `api/.data/airly.db` (SQLite, outside git). The exchange rate is kept in the API's memory for 1 hour, so restarting the API fetches it again. Going back to a month within that window does not query Google.
- **Actualizar** (Refresh), below the calendar, requests the month with `refresh=true`: it ignores the cache and queries every day of the month again. Use it only when you need it.
- If many queries run back to back (many refreshes or many new months), Google may ask for an anti-bot verification and block the IP for a while:
  - if there are saved prices, even expired ones, the app keeps showing them with the notice "Google bloqueó la búsqueda; mostrando precios guardados" ("Google blocked the search; showing saved prices");
  - if nothing is saved, it shows "Google pidió verificación y bloqueó la búsqueda" ("Google asked for verification and blocked the search"). Wait a few minutes and press **Reintentar** (Retry).
- Airly runs locally on purpose: Google is less likely to ask for verification from a residential IP than from a cloud server. There is no deployment configuration.
- To start with an empty cache, delete `api/.data/airly.db` while the API is stopped.

## Known limitations

- Searches are one way, for 1 adult in economy, with at most one stop. Google Flights is queried in USD with the `es-419` language and `AR` country settings.
- Only the current month and the next 11 months can be searched.
- The checked bag is an **estimate** ("est."), not airline data. It is built from two tables in `web/src/domain/`, each row with its source and the date it was checked:
  - `baggagePolicy.ts` says whether the cheapest fare includes a bag, by airline and route type: domestic (both airports in Argentina), regional (both in South America) or intercontinental (everything else, see `routeScope.ts`).
  - `bagFees.ts` stores what adding a checked bag costs, in US dollars. Fees that the official page publishes as "from" are marked as **minimum**, and the tooltip says so ("Valija desde +US$ 35", "Tarifa mínima publicada por la aerolínea · est."). Aerolíneas Argentinas charges **per leg**: its fee is added once for every leg it flies. Amounts published in pesos were converted to dollars at the official selling rate of 1625 ARS/USD on 2026-11-26 (JetSMART: $ 12.590 → US$ 7,75; Aerolíneas Argentinas domestic: $ 42.350 → US$ 26,06).
- The bag is assumed **not included unless the data** says otherwise. The airline that counts is the one flying the **first leg**.
- With **Precio con valija** on, each flight's price is its fare plus the bag. The calculation happens in the browser and makes no new API request. In pesos, the bag is converted with the same rate as the fare.
- Each flight shows a **bag icon** next to the airline, with no text. Its color and mark tell the case:
  - green with ✓: the bag is included;
  - amber with +: the fee published by the airline is added;
  - amber with + and a dotted outline: the generic estimate is added;
  - red, struck through: not included and the cost is unknown;
  - gray with ?: no data.
- Hovering the icon or focusing it with Tab opens a tooltip with the amount and where it comes from, for example "Valija +US$ 70" (or "Incluye valija +US$ 70" when **Precio con valija** is on) with "Tarifa publicada por la aerolínea · est." below, or "Valija desde +US$ 35" with "Tarifa mínima publicada por la aerolínea · est." when the airline only publishes a minimum. Escape closes it. It is the same text the screen reader announces. At the bottom of the day panel, a legend explains the five icons.
- If the airline has no bag fee for that route type, a **generic estimate** is used: the median of the known fees for domestic, regional or intercontinental flights. Only when there is no fee at all for that route type does the flight have no data: with the filter on, it leaves the calendar and appears in the day panel under **Sin dato de valija** (no bag data), with its fare without the bag. A day where every flight lacks data shows no price.
- Today the fee table covers six airlines (JetSMART, Aerolíneas Argentinas, LATAM, American, Delta and Iberia). All other flights use the generic estimate. Fees change: check the source before trusting the amount.
- The price may change when you open Google Flights or the provider. That is why each month shows how old its prices are.
- In pesos, the conversion uses the card dollar rate ("dólar tarjeta") for international flights and the official rate ("oficial") for Argentine domestic flights. The calendar abbreviates amounts from $ 1.000.000 in millions (for example `$ 1,18 M`). The day panel and each day's accessible label show the full amount.

## Release verification

1. `npm test`, `npm run lint`, `npx --prefix web tsc --noEmit -p web/tsconfig.app.json` and `npm --prefix web run contrast`, all green.
2. `uv --directory api run pytest -m live -v` green.
3. With `npm run dev`, open `http://localhost:5173/?from=BUE&to=MAD&month=<next month>` and check that:
   - with no destination (`http://localhost:5173/`), the welcome screen animates the route and a chip searches that destination with the month chosen in the search bar;
   - the search shows the departure board and the loading days, and then the prices cascade in;
   - the cheapest day is selected;
   - **Directo** and **Precio con valija** change prices instantly, with a single `GET /api/month` in the Network tab;
   - **Calendario** ↔ **Gráfico** morphs each day into its bar and keeps the selected day; the chart shows the axis, the flags, each bar's tooltip and the summary, with no decimals also with **Precio con valija**;
   - the day with the fairest flight shows a dotted border and ⚖, with the legend "★ día más barato · ⚖ día con el vuelo más justo", and in **Gráfico** the bars have the color of their cell;
   - the day panel puts the fairest, cheapest and fastest flights first, with their chips, and "⚖ Más justo" matches the marked day;
   - hovering or tabbing to a flight shows the bar on the left, the content shift, the price in the primary color and the › chevron; a click anywhere on the row opens the flight on Google Flights in a new tab; the bag icon opens its tooltip without opening the link;
   - the month arrows bring the new month in from the side you clicked;
   - **US$** / **$** converts the prices and shows the rate used;
   - ☾ switches the theme with an expanding circle, and the theme persists after a reload;
   - the browser Back and Forward buttons restore the search;
   - the calendar works with the keyboard: Tab enters the selected day, arrow keys move and Enter selects;
   - with "Reduce motion" enabled in macOS, changes happen without animation;
   - in a 1024 px window there is no horizontal scroll and every price fits on one line, in dollars and in pesos.

## License

Released under the [MIT License](LICENSE).
