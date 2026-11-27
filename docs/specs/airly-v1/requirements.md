# Airly v1: requisitos

> Spec-Driven Development. Orden: `requirements.md` (este archivo) → `design.md` → `tasks.md`.
> Fecha: 2026-11-26. Estado: aprobado (2026-11-26).

## Contexto

Airly es una herramienta personal para encontrar el día más barato de un mes para volar **solo ida** entre dos ciudades. La usa una sola persona, en su computadora, sin cuentas. El éxito es: elegir ruta y mes, ver de un vistazo qué día conviene con los filtros de escalas y valija, y llegar en un clic a dónde comprar ese vuelo.

Los requisitos usan formato EARS (`CUANDO … EL SISTEMA DEBE …`). Cada uno tiene un ID para trazarlo en el diseño y en las tareas.

## R1. Búsqueda

- **R1.1** EL SISTEMA DEBE permitir elegir origen, destino y mes, con origen y destino por ciudad (todos sus aeropuertos) o por aeropuerto puntual.
- **R1.2** CUANDO el usuario elige una ciudad con varios aeropuertos (por ejemplo Buenos Aires: EZE y AEP), EL SISTEMA DEBE buscar en todos ellos a la vez.
- **R1.3** EL SISTEMA DEBE buscar solo ida, para 1 adulto, en clase turista.
- **R1.4** EL SISTEMA DEBE permitir elegir meses desde el actual hasta 11 meses hacia adelante.
- **R1.5** CUANDO el mes elegido es el actual, EL SISTEMA DEBE mostrar deshabilitados los días ya pasados y no consultarlos.
- **R1.6** EL SISTEMA DEBE abrir por defecto con origen Buenos Aires (EZE + AEP).

## R2. Vista mensual

- **R2.1** EL SISTEMA DEBE mostrar un calendario del mes, con semanas de lunes a domingo, y en cada día el precio más bajo que cumple los filtros activos.
- **R2.2** EL SISTEMA DEBE colorear cada día como barato, medio o caro según su precio relativo al resto de los días del mes con los mismos filtros, y marcar con ★ el día más barato.
- **R2.3** EL SISTEMA DEBE ofrecer un control **Calendario / Gráfico** que cambia entre la grilla y un gráfico de barras (una barra por día, altura proporcional al precio). En modo gráfico, EL SISTEMA DEBE además mostrar el costo:
  - un eje a la izquierda con tres valores (mínimo, medio y máximo del mes) y líneas guía punteadas a esa altura;
  - un cartel con el precio sobre la barra del día más barato (con ★) y sobre la del día elegido (si es el mismo día, un solo cartel con ★);
  - un tooltip en cada barra, al pasar el mouse o enfocarla, con el precio y el día (por ejemplo "US$ 1.261 · Domingo 13 de diciembre");
  - un resumen debajo del gráfico: "Mín US$ 664 · Promedio US$ 1.130 · Máx US$ 1.655", calculado sobre los días con precio y con los filtros y la moneda vigentes.

  Los valores del eje usan formato compacto: en US$ "664" o "1,26k"; en $ "950k" o "1,18M". El cartel, el tooltip y el resumen usan el formato completo. Las barras mantienen el escalado actual (15 % para el mínimo, 100 % para el máximo). Las barras usan el mismo color de fondo que su celda del calendario (barato, medio o caro), con un borde de 2 px del color del precio de esa celda, para que el gráfico y el calendario se vean iguales y las barras se distingan sobre la superficie. *(Cambio 2026-11-26.)* *(Cambio 2026-11-26: el usuario eligió la opción B del mockup de gráfico.)*
- **R2.4** CUANDO el usuario cambia entre Calendario y Gráfico, EL SISTEMA DEBE mantener el día elegido, los filtros y el panel del día.
- **R2.5** CUANDO un día no tiene vuelos que cumplan los filtros, EL SISTEMA DEBE mostrarlo apagado y sin precio.
- **R2.6** CUANDO la consulta de un día falla, EL SISTEMA DEBE mostrar ese día como "no se pudo consultar" sin romper el resto del mes.
- **R2.7** EL SISTEMA DEBE permitir pasar al mes anterior o siguiente con flechas, dentro del rango de R1.4.
- **R2.8** EL SISTEMA DEBE indicar la antigüedad de los precios mostrados ("precios de hace 2 h") y permitir actualizarlos a pedido.

- **R2.9** CUANDO todavía no hay destino, EL SISTEMA DEBE mostrar una bienvenida en lugar del calendario, con:
  - una animación arriba: el avión despega del origen, dibuja una ruta en arco y cae un pin con el nombre de un destino sugerido. Cada vuelta (~4 s) muestra otro destino de la lista y resalta su chip;
  - el título "¿A dónde querés volar?" y el texto "Elegí un destino y te mostramos el día más barato de todo el mes.";
  - chips con destinos sugeridos: Madrid (MAD), Miami (MIA), Río de Janeiro (RIO), Santiago (SCL), Nueva York (NYC), Roma (ROM), Bariloche (BRC) y Cancún (CUN). Se omite el que coincida con el origen. Al hacer clic en un chip se completa el destino y arranca la búsqueda con el origen y el mes elegidos en la barra, aunque todavía no se hayan buscado (entrada nueva en el historial, como una búsqueda normal);
  - tres pasos: "1 Destino · 2 Mirá el mes · 3 Elegí el día".

  Con movimiento reducido, la ruta aparece dibujada, el pin queda fijo en el primer destino y no hay rotación. La animación es decorativa (`aria-hidden`); los chips son botones con su nombre. *(Cambio 2026-11-26: reemplaza el texto "Elegí un destino para ver el mes"; el usuario eligió la opción "El avión traza la ruta".)*

- **R2.10** EL SISTEMA DEBE marcar con ⚖ y un borde punteado el día del **vuelo más justo del mes**. Los candidatos son el vuelo "más justo" de cada día (R4.6); se escalan precio y duración entre todos los vuelos con precio del mes y gana el de menor suma; en empate gana el más barato, después el más rápido y después el día más temprano. En modo gráfico, el ⚖ va sobre esa barra. Los precios de las celdas no cambian. Debajo del calendario hay una leyenda: "★ día más barato · ⚖ día con el vuelo más justo". El nombre accesible de ese día suma ", vuelo más justo del mes". *(Agregado 2026-11-26.)* *(Cambio 2026-11-26: así el ⚖ del calendario siempre coincide con el chip "⚖ Más justo" de ese día.)*

## R3. Filtros

- **R3.1** EL SISTEMA DEBE ofrecer un filtro de escalas con dos opciones excluyentes: **Directo** y **Hasta 1 escala** (esta última por defecto).
- **R3.2** EL SISTEMA NO DEBE mostrar nunca vuelos con 2 o más escalas.
- **R3.3** EL SISTEMA DEBE ofrecer un filtro **🧳 Precio con valija** que se prende o apaga. Prendido, el precio de cada vuelo pasa a ser su tarifa más el costo estimado de una valija facturada (R5), y el calendario, los colores y el panel usan ese precio con valija. *(Cambio 2026-11-26: reemplaza al filtro "Valija incluida", que con datos reales dejaba el mes vacío porque casi ninguna tarifa barata incluye valija.)*
- **R3.4** CUANDO el usuario cambia un filtro, EL SISTEMA DEBE recalcular precios, colores y panel sin volver a consultar a la fuente de datos.

## R4. Panel del día

- **R4.1** CUANDO el usuario elige un día, EL SISTEMA DEBE mostrar a la derecha los vuelos de ese día que cumplen los filtros en este orden: primero el **más justo**, después el **más barato**, después el **más rápido** (R4.6), y luego el resto del más barato al más caro. Cada vuelo aparece una sola vez. El subtítulo dice "N opciones · más justo, más barato y más rápido primero". *(Cambio 2026-11-26.)*
- **R4.2** Cada vuelo DEBE mostrar: aerolínea(s), horario de salida y llegada (con "+1" si llega otro día), duración total, escalas (con el aeropuerto de escala), ícono de valija estimada (R5.5) y precio.
- **R4.3** Toda la fila de cada vuelo DEBE ser clickeable y abrir, en una pestaña nueva, la página de ese vuelo en Google Flights con la lista de proveedores. No hay botón "Ver ofertas". Al pasar el mouse o enfocar la fila con el teclado:
  - aparece una barra de color a la izquierda;
  - el contenido se corre unos píxeles;
  - el precio toma el color principal;
  - entra una flecha › por la derecha.

  El nombre accesible de la fila dice aerolínea, precio y "abre Google Flights en otra pestaña". El ícono de valija conserva su tooltip con mouse y teclado. *(Cambio 2026-11-26: el usuario eligió la opción B del mockup de filas.)*
- **R4.4** CUANDO el día elegido no tiene vuelos que cumplan los filtros, EL SISTEMA DEBE mostrar un estado vacío que lo explique y sugiera cambiar día o filtros.
- **R4.5** Al cargar un mes, EL SISTEMA DEBE dejar elegido el día más barato.

- **R4.6** EL SISTEMA DEBE destacar tres vuelos de referencia entre los del día que cumplen los filtros, usando el precio mostrado (con valija si el filtro está prendido) y la duración total:
  - **Más justo:** se normalizan precio y duración a 0–1 dentro del día (0 = el más barato o el más rápido; si todos son iguales, 0) y gana la menor suma. En empate gana el más barato y después el más rápido.
  - **Más barato:** el de menor precio. En empate gana el más rápido.
  - **Más rápido:** el de menor duración. En empate gana el más barato.

  Cada uno lleva un chip: "⚖ Más justo", "★ Más barato" y "⚡ Más rápido". Un vuelo puede llevar varios chips. Los vuelos sin precio de valija conocido (sección "Sin dato de valija") no participan. *(Agregado 2026-11-26.)*

## R5. Valija estimada

- **R5.1** EL SISTEMA DEBE estimar cuánto cuesta agregar una valija facturada a la tarifa más barata de cada vuelo, a partir de dos tablas por aerolínea y tipo de vuelo (nacional, regional, intercontinental): si la tarifa más barata incluye valija (costo 0) y cuánto cobra la aerolínea por la primera valija (en US$). Las tarifas salen de páginas oficiales de cada aerolínea, con URL y fecha. CUANDO la página solo publica un piso ("desde US$ 35"), la tabla lo marca como **mínimo** y EL SISTEMA DEBE mostrarlo como mínimo (R5.5). CUANDO la aerolínea cobra la valija por tramo, EL SISTEMA DEBE sumarla una vez por cada tramo que vuela esa aerolínea. *(Cambio 2026-11-26: Aerolíneas Argentinas publica sus tarifas por tramo; JetSMART, Aerolíneas Argentinas en cabotaje, LATAM e Iberia publican solo mínimos.)*
- **R5.2** Salvo que la tabla diga que la tarifa más barata incluye valija, EL SISTEMA DEBE asumir que no la incluye, porque es lo habitual en 2026, y sumar lo que cobra la aerolínea por la primera valija.
- **R5.3** CUANDO no se conoce lo que cobra la aerolínea, EL SISTEMA DEBE usar un **estimado genérico** para ese tipo de vuelo: la mediana de las tarifas conocidas de ese tipo de vuelo, marcada como estimado genérico (R5.5). Esos vuelos cuentan para el precio del día. Solo CUANDO no hay ninguna tarifa conocida para ese tipo de vuelo, EL SISTEMA DEBE mostrar el vuelo como "Valija: sin dato" (R5.5); con el filtro "Precio con valija" prendido, ese vuelo no cuenta para el precio del día y el panel lo lista aparte, en una sección "Sin dato de valija", con su tarifa sin valija. *(Cambio 2026-11-26: el usuario eligió combinar tarifas investigadas con un estimado genérico.)*
- **R5.4** CUANDO un vuelo tiene tramos con distintas aerolíneas, EL SISTEMA DEBE usar la aerolínea del primer tramo para estimar la valija.
- **R5.5** EL SISTEMA DEBE mostrar la valija de cada vuelo con un **ícono de valija** junto al nombre de la aerolínea, sin texto. El color y la marca del ícono indican el caso:

  | Caso | Color | Marca |
  |---|---|---|
  | incluida | verde | ✓ |
  | costo publicado por la aerolínea (exacto o mínimo) | ámbar | + |
  | estimado genérico | ámbar, contorno punteado | + |
  | no incluida, sin costo conocido | rojo | tachada |
  | sin dato | gris | ? |

  Al pasar el mouse o enfocar el ícono con el teclado, un **tooltip** muestra dos líneas: el valor y de dónde sale. El mismo texto es el nombre accesible del ícono. Textos exactos (en pesos, el monto en $):

  | Caso | Línea 1 (filtro apagado / prendido) | Línea 2 |
  |---|---|---|
  | incluida | "Valija incluida" | "Según la tarifa de la aerolínea · est." |
  | costo publicado | "Valija +US$ 70" / "Incluye valija +US$ 70" | "Tarifa publicada por la aerolínea · est." |
  | costo publicado mínimo | "Valija desde +US$ 35" / "Incluye valija desde +US$ 35" | "Tarifa mínima publicada por la aerolínea · est." |
  | estimado genérico | "Valija ~+US$ 60" / "Incluye valija ~+US$ 60" | "Estimado genérico para vuelos nacionales / regionales / intercontinentales" |
  | no incluida | "Sin valija incluida" | "Costo de la valija sin dato · est." |
  | sin dato | "Valija: sin dato" | "No tenemos datos de esta aerolínea" |

  El panel muestra al pie una leyenda de una línea con los cinco íconos: incluida · se suma · estimado genérico · no incluida · sin dato. Con el filtro prendido, el precio mostrado es el total con valija; si la tarifa es un mínimo, ese total también es un mínimo. *(Cambio 2026-11-26: reemplaza las etiquetas de texto. Se suma la fila "costo publicado mínimo" para no presentar un piso como monto exacto.)*
- **R5.6** En pesos, el costo de la valija se convierte con la misma cotización que el vuelo (R6.2).

## R6. Moneda

- **R6.1** EL SISTEMA DEBE mostrar los precios en dólares (US$) por defecto.
- **R6.2** EL SISTEMA DEBE ofrecer un botón chico **US$ / $** que pasa todos los precios a pesos argentinos con la cotización del día: **dólar tarjeta** para vuelos internacionales y **dólar oficial** para vuelos de cabotaje (origen y destino en Argentina), que se venden en pesos sin la percepción del 30 %.
- **R6.3** CUANDO los precios están en pesos, EL SISTEMA DEBE mostrar qué cotización se usó y de qué fecha.
- **R6.4** CUANDO la cotización no está disponible, EL SISTEMA DEBE deshabilitar el botón de pesos y explicar por qué.

## R7. Tema

- **R7.1** EL SISTEMA DEBE tener un modo claro y un modo oscuro con la paleta Índigo (cambio 2026-11-26; antes Cielo / Pista nocturna), y un botón para cambiar entre ellos.
- **R7.2** La primera vez, EL SISTEMA DEBE usar el tema del sistema operativo. Después, DEBE recordar el último tema elegido.

## R8. Animaciones

- **R8.1** Búsqueda: mientras se consultan precios, se muestra un **tablero de partidas**. Unas solapas estilo cartel de aeropuerto giran letras al azar y se van asentando en los códigos de la búsqueda (por ejemplo, BUE ✈ MAD), una solapa tras otra. Mientras siga buscando, el giro se repite cada ~2,8 s. El texto "Buscando en todos los proveedores…" va debajo. Las celdas del calendario muestran un esqueleto que brilla. *(Cambio 2026-11-26: reemplaza al avión en arco.)*
- **R8.2** Resultados: las celdas aparecen en cascada en diagonal y cada precio cuenta hasta su valor.
- **R8.3** Calendario ↔ Gráfico: cada celda se transforma en su barra, y viceversa.
- **R8.4** Panel del día: entra deslizándose desde la derecha y los vuelos aparecen uno tras otro.
- **R8.5** Cambio de mes: el mes nuevo entra deslizándose desde el lado de la flecha tocada.
- **R8.6** Filtros: los precios cambian contando, las barras cambian de altura y los días sin vuelos se apagan con transición.
- **R8.7** Tema: el tema nuevo se revela en un círculo que se expande desde el botón.
- **R8.8** CUANDO el sistema operativo tiene activado "reducir movimiento", EL SISTEMA DEBE mostrar los cambios sin animación.

## R9. Errores y límites de la fuente

- **R9.1** CUANDO la fuente de datos bloquea la consulta (por ejemplo, la verificación anti-bots de Google), EL SISTEMA DEBE avisarlo con un mensaje claro y seguir mostrando lo que haya guardado.
- **R9.2** EL SISTEMA DEBE guardar los resultados de cada día consultado durante 6 horas y reusarlos en vez de volver a consultar.

## R10. Plataforma

- **R10.1** EL SISTEMA DEBE correr completo en la computadora del usuario (macOS), y arrancar con un solo comando.
- **R10.2** EL SISTEMA DEBE estar pensado para pantallas de escritorio de 1024 px de ancho o más.
- **R10.3** La interfaz DEBE estar en español.
- **R10.4** EL SISTEMA DEBE poder navegarse con teclado (flechas para moverse por el calendario, Enter para elegir) y cumplir contraste WCAG AA en los dos temas.

## Fuera de alcance (v1)

Ida y vuelta, multi-ciudad, más de un pasajero, otras clases de cabina, comprar dentro de la app, alertas de precio, historial o rutas guardadas, más de un usuario, publicar en internet, versión para celular.
