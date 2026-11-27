# Airly
Discover flights. Explore the world.

Herramienta personal para encontrar el día más barato de un mes para volar solo ida entre dos ciudades. Corre completa en tu computadora: una web en React (`web/`) y una API chica en Python (`api/`) que lee Google Flights con [`fli`](https://github.com/punitarani/fli).

La especificación está en [`docs/specs/airly-v1/`](docs/specs/airly-v1/): `requirements.md`, `design.md` y `tasks.md`.

## Requisitos

- macOS, con una pantalla de escritorio de 1024 px de ancho o más
- Node 22+ (con npm)
- Python 3.12+
- [uv](https://docs.astral.sh/uv/)

## Primeros pasos

```bash
npm run setup
npm run dev
```

`npm run setup` instala todo lo necesario (la raíz, `web/` y `api/`) y alcanza con correrlo una vez. Después abrí <http://localhost:5173>. Por ejemplo, Buenos Aires → Madrid en marzo de 2027:
<http://localhost:5173/?from=BUE&to=MAD&month=2027-03>.

La web corre en el puerto 5173 y manda `/api` a la API, que corre en el puerto 8787.

## Qué muestra

- **Bienvenida.** Sin destino, en lugar del calendario aparece "¿A dónde querés volar?": un avión traza una ruta en arco y cae un pin con un destino sugerido, que cambia cada 4 segundos y resalta su chip. Los chips (Madrid, Miami, Río de Janeiro, Santiago, Nueva York, Roma, Bariloche y Cancún, sin el origen) buscan ese destino con el origen y el mes que estén elegidos en la barra, aunque todavía no hayas tocado **Buscar**. Con "Reducir movimiento" la ruta queda dibujada y el destino no cambia.
- **Búsqueda.** Mientras se consultan los precios, un tablero de partidas gira sus letras hasta mostrar los códigos de la búsqueda (por ejemplo BUE ✈ MAD) y los días del calendario brillan en carga.
- **Calendario y gráfico.** El calendario muestra el precio mínimo de cada día con su color y una ★ en el más barato. El día con el vuelo más justo del mes lleva borde punteado y un ⚖, y también el ⚖ sobre su barra en **Gráfico**. Debajo va la leyenda "★ día más barato · ⚖ día con el vuelo más justo". En **Gráfico**, cada día es una barra con el mismo color que su celda del calendario (relleno suave y borde en el color del precio); a la izquierda hay un eje con el mínimo, el medio y el máximo del mes (`664`, `1,26k`, `950k`, `1,18M`) y líneas guía; el día más barato y el elegido llevan un cartel con su precio; cada barra muestra precio y día en un tooltip al pasar el mouse o enfocarla; y debajo va el resumen "Mín · Promedio · Máx". Todos los montos son enteros, también con la valija sumada.
- **Panel del día.** Ordena los vuelos: más justo, más barato, más rápido y el resto por precio. Cada uno de esos tres lleva su chip: "⚖ Más justo", "★ Más barato" y "⚡ Más rápido". "Más justo" es el mejor equilibrio entre precio y tiempo de vuelo: se escalan precio y duración de 0 a 1 dentro del día, gana la suma más baja y, si empatan, el más barato y después el más rápido. El ⚖ del calendario siempre coincide con el chip "⚖ Más justo" de ese día. Toda la fila es un link a Google Flights, y el ícono de valija abre su tooltip sin abrir el link.

## Comandos

Desde la raíz del repo:

- `npm run setup`: instala las dependencias de la raíz (`concurrently`), de `web/` y de `api/`.
- `npm run dev`: levanta la API (puerto 8787) y la web (puerto 5173) juntas.
- `npm test`: corre los tests de web (Vitest) y de api (pytest). No consulta a Google.
- `npm run lint`: corre `oxlint` en web, y `ruff check` y `ruff format --check` en api.

Desde la raíz, para la web:

- `npm --prefix web run build`: chequea los tipos y arma la web en `web/dist/`.
- `npm --prefix web run storybook`: abre el Design System en <http://localhost:6006>, con cada componente en tema claro y oscuro.
- `npm --prefix web run build-storybook`: arma Storybook estático en `web/storybook-static/`.
- `npm --prefix web run contrast`: verifica que los pares de colores de `web/src/design-system/tokens.css` y los fondos compuestos que usan los componentes (chips activos, badges, celdas del calendario) cumplan contraste WCAG AA en los dos temas: 4,5:1 para texto (también los chips de vuelo destacado) y 3:1 para los íconos de valija y los bordes de las barras del gráfico.
- `npx --prefix web tsc --noEmit -p web/tsconfig.app.json`: chequea los tipos sin generar archivos.

Para un solo archivo de tests:

- web: `npm --prefix web run test -- --run src/domain/currency.spec.ts`
- api: `uv --directory api run pytest tests/test_month.py -v`

## Prueba real contra Google Flights

```bash
uv --directory api run pytest -m live -v
```

Busca una fecha real en Google Flights para detectar a tiempo si `fli` dejó de funcionar. Está marcada como `live` y no corre con `npm test`.

## Google Flights, caché y bloqueos

- `fli` lee la página pública de Google Flights. No es una API oficial.
- Un mes son unas 30 consultas, una por día, y tarda unos 10 segundos. Mientras tanto, la pantalla muestra el tablero de partidas y los días en carga.
- Cada día consultado se guarda 6 horas en `api/.data/airly.db` (SQLite, fuera de git). La cotización del dólar se guarda 1 hora. Volver a un mes dentro de ese plazo no consulta a Google.
- **Actualizar**, debajo del calendario, pide el mes con `refresh=true`: ignora la caché y vuelve a consultar todos los días del mes. Usalo solo cuando lo necesites.
- Si se hacen muchas consultas seguidas (muchos `refresh` o muchos meses nuevos), Google puede pedir una verificación anti-bots y bloquear la IP por un rato:
  - si hay precios guardados, la app los sigue mostrando con el aviso "Google bloqueó la búsqueda; mostrando precios guardados";
  - si no hay nada guardado, muestra "Google pidió verificación y bloqueó la búsqueda". Esperá unos minutos y tocá **Reintentar**.
- Para empezar con la caché vacía, borrá `api/.data/airly.db` con la API apagada.

## Limitaciones conocidas

- La valija facturada es una **estimación** ("est."), no un dato de la aerolínea. Se arma con dos tablas en `web/src/domain/`, cada fila con su fuente y la fecha en que se consultó:
  - `baggagePolicy.ts` dice si la tarifa más barata incluye valija, según aerolínea y tipo de ruta (cabotaje, regional o intercontinental).
  - `bagFees.ts` guarda lo que cuesta agregar una valija despachada, en dólares. Las tarifas que la página oficial publica como "desde" quedan marcadas como **mínimas**, y el tooltip lo dice ("Valija desde +US$ 35", "Tarifa mínima publicada por la aerolínea · est."). Aerolíneas Argentinas cobra **por tramo**: su tarifa se suma una vez por cada tramo que vuela. Los montos publicados en pesos se pasaron a dólares con el oficial venta de 1625 ARS/USD del 2026-11-26 (JetSMART: $ 12.590 → US$ 7,75; Aerolíneas cabotaje: $ 42.350 → US$ 26,06).
- Se asume que la valija **no está incluida salvo dato** que diga lo contrario. La aerolínea que cuenta es la del **primer tramo** del vuelo.
- Con **🧳 Precio con valija** prendido, el precio de cada vuelo es su tarifa más la valija. El cálculo se hace en el navegador y no pide nada nuevo a la API. En pesos, la valija se convierte con la misma cotización que la tarifa.
- Cada vuelo muestra un **ícono de valija** junto a la aerolínea, sin texto. El color y la marca dicen el caso:
  - verde con ✓: la valija está incluida;
  - ámbar con +: se suma la tarifa publicada por la aerolínea;
  - ámbar con +, contorno punteado: se suma el estimado genérico;
  - roja tachada: no está incluida y no se sabe cuánto cuesta;
  - gris con ?: no hay dato.
- Al pasar el mouse o enfocar el ícono con Tab, un tooltip muestra el monto y de dónde sale, por ejemplo "Incluye valija +US$ 70" y debajo "Tarifa publicada por la aerolínea · est.", o "Valija desde +US$ 35" y "Tarifa mínima publicada por la aerolínea · est." cuando la aerolínea solo publica un mínimo. Escape lo cierra. Es el mismo texto que lee el lector de pantalla. Al pie del panel del día, una leyenda explica los cinco íconos.
- Si la aerolínea no tiene tarifa de valija para ese tipo de vuelo, se usa un **estimado genérico**: la mediana de las tarifas conocidas para vuelos nacionales, regionales o intercontinentales. Solo si no hay ninguna tarifa para ese tipo de vuelo, el vuelo queda sin dato: con el filtro prendido, sale del calendario y aparece en el panel del día, bajo **Sin dato de valija**, con su tarifa sin valija. Un día con todos los vuelos sin dato se ve sin precio.
- Hoy la tabla de tarifas tiene seis aerolíneas (JetSMART, Aerolíneas Argentinas, LATAM, American, Delta e Iberia). El resto de los vuelos usa el estimado genérico. Las tarifas cambian: revisá la fuente antes de confiar en el monto.
- El precio puede cambiar al entrar a Google Flights o al proveedor. Por eso cada mes muestra la antigüedad de sus precios.
- En pesos, la conversión usa el dólar tarjeta para vuelos internacionales y el dólar oficial para cabotaje. El calendario abrevia en millones los montos desde $ 1.000.000 (por ejemplo `$ 1,18 M`). El panel del día y la etiqueta accesible de cada día muestran el monto completo.

## Verificación de una versión

1. `npm test`, `npm run lint`, `npx --prefix web tsc --noEmit -p web/tsconfig.app.json` y `npm --prefix web run contrast`, todo en verde.
2. `uv --directory api run pytest -m live -v` en verde.
3. Con `npm run dev`, abrir `http://localhost:5173/?from=BUE&to=MAD&month=<mes siguiente>` y revisar:
   - sin destino (`http://localhost:5173/`), la bienvenida anima la ruta y un chip busca ese destino con el mes elegido en la barra;
   - la búsqueda muestra el tablero de partidas y los días en carga, y después los precios entran en cascada;
   - queda elegido el día más barato;
   - **Directo** y **🧳 Precio con valija** cambian los precios al instante, con un solo `GET /api/month` en la pestaña Network;
   - **Calendario** ↔ **Gráfico** transforma cada día en su barra y mantiene el día elegido; el gráfico muestra el eje, los carteles, el tooltip de cada barra y el resumen, sin decimales también con **Precio con valija**;
   - el día con el vuelo más justo muestra borde punteado y ⚖, con la leyenda "★ día más barato · ⚖ día con el vuelo más justo", y en **Gráfico** las barras tienen el color de su celda;
   - el panel del día ordena más justo, más barato y más rápido primero, con sus chips, y el "⚖ Más justo" coincide con el día marcado;
   - al pasar el mouse o tabular por un vuelo aparecen la barra a la izquierda, el corrimiento del contenido, el precio en el color primario y el chevron ›; un click en cualquier parte de la fila abre el vuelo en Google Flights en otra pestaña; el ícono de valija abre su tooltip sin abrir el link;
   - las flechas del mes hacen entrar el mes nuevo desde el lado tocado;
   - **US$** / **$** convierte los precios y muestra la cotización usada;
   - ☾ cambia el tema con un círculo que se expande, y el tema se mantiene al recargar;
   - Atrás y Adelante del navegador restauran la búsqueda;
   - el calendario se usa con teclado: Tab entra al día elegido, las flechas se mueven y Enter elige;
   - con "Reducir movimiento" activado en macOS, los cambios ocurren sin animación;
   - en una ventana de 1024 px no hay scroll horizontal y cada precio entra en una línea, en dólares y en pesos.
