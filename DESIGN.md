---
name: Sistema Compras Subatir
description: Sala de control de compras y stock de Subatir S.A. / Prolimpio — oscura, densa y precisa
colors:
  night: "#07090f"
  night-raised: "#0c1119"
  night-panel: "#111926"
  petroleum: "#0e8aaa"
  petroleum-deep: "#0a5f77"
  signal-cyan: "#1bc8ff"
  beacon-orange: "#f97316"
  beacon-orange-deep: "#c2580a"
  beacon-orange-soft: "#fb923c"
  ok-green: "#22c55e"
  warn-amber: "#f59e0b"
  danger-red: "#ef4444"
  info-violet: "#a78bfa"
  ink: "#e2e8f0"
  ink-muted: "#75869d"
  ink-soft: "#8ea0b8"
  glass: "rgba(255,255,255,.04)"
  glass-strong: "rgba(255,255,255,.08)"
  hairline: "rgba(255,255,255,.07)"
  hairline-strong: "rgba(255,255,255,.13)"
  focus-ring: "#4dd6ff"
typography:
  display:
    fontFamily: "Manrope, 'DM Sans', sans-serif"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.3px"
  headline:
    fontFamily: "Manrope, 'DM Sans', sans-serif"
    fontSize: "13.5px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.1px"
  title:
    fontFamily: "Manrope, 'DM Sans', sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.3px"
  body:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  body-table:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Manrope, 'DM Sans', sans-serif"
    fontSize: "10px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.6px"
  figure:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.5px"
  figure-inline:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: "7px"
  sm: "8px"
  md: "9px"
  lg: "11px"
  card: "14px"
  modal: "18px"
  pill: "20px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  page-x: "24px"
components:
  button:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
    typography: "{typography.label}"
  button-primary:
    backgroundColor: "{colors.petroleum}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-orange:
    backgroundColor: "{colors.beacon-orange}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-mobile:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "11px 15px"
    height: "44px"
  input:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "9px 12px"
  card:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.card}"
  kpi:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "12px 14px"
    typography: "{typography.figure}"
  table-header:
    backgroundColor: "rgba(14,138,170,.15)"
    textColor: "{colors.signal-cyan}"
    typography: "{typography.label}"
    padding: "9px 11px"
  pill:
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  modal:
    backgroundColor: "{colors.night-raised}"
    rounded: "{rounded.modal}"
    padding: "20px 24px"
---

# Design System: Sistema Compras Subatir

> Sistema visual de la versión 2.0 (30/11/2026). Los tokens viven en `sistema.css`, que cargan todas las páginas de
> las dos apps antes de su propio estilo; los nombres viejos de cada módulo apuntan ahí. Ver "Estado actual" al final.

## Overview

**Creative North Star: "La sala de control"**

La app es el tablero nocturno de una planta: fondo casi negro con un velo de petróleo, números en letra de máquina y cada módulo con su propia luz de color. Quien la usa pasa horas frente a ella, cruzando tablas largas, así que el tablero no compite con los datos: el color lo llevan los estados (pendiente, atrasado, recibido) y la luz de cada módulo, no la decoración.

Densidad alta y ordenada. Tablas compactas, filtros a la vista, KPIs arriba. El vidrio (tarjetas translúcidas con borde fino y sombra larga) separa zonas sin cajas pesadas. El naranja es la baliza: marca la marca (anillo del logo) y lo que pide acción; el cian petróleo es la señal de "esto es interactivo / esto es el sistema".

Es una evolución, no un rediseño (PRODUCT.md: "refina, no reemplaza"). Oscuro es el modo por defecto; el modo claro lo elige cada persona y lo genera `tema.js` convirtiendo estos mismos colores.

**Key Characteristics:**
- Fondo noche (#07090f) con resplandores radiales muy tenues (violeta arriba a la izquierda, petróleo abajo a la derecha, naranja al centro) y ruido de 3 %.
- Tarjetas de vidrio: relleno blanco al 4 %, borde blanco al 7 %, radio 14 px, sombra larga y difusa.
- Tres voces tipográficas: Manrope (estructura), DM Sans (lectura), IBM Plex Mono (cifras).
- Una luz por módulo en el menú "Mando iluminado"; el módulo abierto se enciende con su color pleno.
- Estados con terna fija: relleno del color al 15 %, borde al 30 %, texto en el tono claro del mismo color.

## Colors

Noche petróleo con una baliza naranja; todo lo demás es estado.

### Primary
- **Señal cian** (`signal-cyan`): encabezados de tabla, foco de campos, cifras del ticker, títulos de sección en degradé, enlaces e insignias informativas. Es el color "del sistema".
- **Petróleo** (`petroleum`, con `petroleum-deep` en degradés): base del botón principal (degradé petróleo → cian), fondos de encabezado de tabla al 15 %, resplandor de fondo.

### Secondary
- **Baliza naranja** (`beacon-orange`, `beacon-orange-deep`, `beacon-orange-soft`): anillo del logo, botón de acción naranja (degradé `beacon-orange-deep` → `beacon-orange`), filas cargadas localmente, cifras que piden atención (pendientes de recibir).

### Tertiary (estados)
- **Verde ok** (`ok-green`): recibido, guardado, al día.
- **Ámbar** (`warn-amber`): pendiente, por vencer.
- **Rojo** (`danger-red`): atrasado, falta dato, error, borrar.
- **Violeta** (`info-violet`): resplandor de fondo y barra de desplazamiento; luz del módulo Stock.

### Neutral
- **Noche** (`night`): fondo de página. **Noche elevada** (`night-raised`): modales, listas desplegables, fondos de `select`. **Panel** (`night-panel`): tercer plano.
- **Tinta** (`ink`): texto principal. **Tinta apagada** (`ink-muted`): rótulos, subtítulos de KPI, celdas vacías. **Tinta suave** (`ink-soft`): texto secundario que todavía tiene que leerse bien.
- **Vidrio** (`glass`, `glass-strong`): relleno de tarjetas y de botones/campos. **Filete** (`hairline`, `hairline-strong`): bordes y separadores.
- **Anillo de foco** (`focus-ring`): contorno de `:focus-visible`.

### Luces de módulo (menú)
Cada módulo tiene su color, definido como terna RGB en `--c` dentro de `nav.css`: Dashboard cian, Pedidos naranja, Recepción verde, Stock violeta, Precios dorado, Proveedores turquesa, Pedidos Varios rosa, Previsión Cloro celeste, Calidad lima, Informes coral, Depósitos azul, Usuarios índigo, Importaciones verde agua.

### Named Rules
**The Baliza Rule.** El naranja marca la marca y lo que pide acción. No se usa para decorar ni para títulos: si todo es naranja, nada lo es.

**The State Triad Rule.** Todo estado se pinta con la misma terna: relleno del color al 12–18 %, borde al 25–40 %, texto en su tono claro (#86efac verde, #fcd34d ámbar, #fca5a5 rojo, #fdba74 naranja). Un estado nuevo copia la terna, no inventa otra.

**The One Light per Module Rule.** El color de un módulo vive en el menú y, como mucho, en el acento de su propia página. Dos módulos no comparten luz salvo que sean del mismo grupo.

**The Readable Muted Rule.** El texto apagado es `ink-muted` (#75869d, 5,1:1 sobre noche). El gris viejo #5a6a80 (3,5:1) no aprueba contraste AA y sale en la etapa 2.

## Typography

**Display Font:** Manrope (con DM Sans de respaldo)
**Body Font:** DM Sans (con system-ui)
**Label/Mono Font:** IBM Plex Mono (con ui-monospace)

**Character:** Manrope pone la estructura (marca, pestañas, títulos, rótulos en mayúscula); DM Sans es la voz de lectura; IBM Plex Mono vuelve cada cifra, número de orden y código una lectura de instrumento.

### Hierarchy
- **Display** (800, 15 px, −0,3 px): nombre de la app junto al logo.
- **Headline** (800, 13,5 px): pestañas de grupo del menú.
- **Title** (700, 14 px, +0,3 px): títulos de sección y de modal (16 px en modal).
- **Body** (400, 14 px, 1,5): texto general, formularios (13 px en campos).
- **Body table** (400, 12 px): celdas de tabla.
- **Label** (700, 10 px, +0,5–0,7 px, MAYÚSCULAS): encabezados de tabla, rótulos de KPI, rótulos de campo.
- **Figure** (Plex Mono 700, 21 px, −0,5 px): valor de KPI. **Figure inline** (Plex Mono 500, 11–12 px): importes, cantidades, fechas y números de OC dentro de tablas, alineados a la derecha.

### Named Rules
**The Instrument Rule.** Toda cifra que se compara (importe, cantidad, fecha, código, número de OC) va en IBM Plex Mono. Texto corrido nunca.

**The Loaded Fonts Rule.** Sólo existen las tres familias del enlace de Google Fonts (Manrope 400–800, DM Sans 300–600, IBM Plex Mono 400–600). Syne no se carga: no se escribe en CSS nuevo.

## Layout

Contenedor `.main` de hasta 1600 px, centrado, con 20 px arriba y 24 px a los costados; las secciones se separan 20 px. Arriba, el encabezado fijo: logo a la izquierda, menú agrupado al centro (pestañas + fila de módulos del grupo) y usuario/tema a la derecha, en grilla `1fr · auto · 1fr` desde 1000 px; si no entra, las pestañas bajan a su renglón (`.baja`).

Orden de cada módulo: KPIs (grilla `auto-fit` de mínimo 140 px, separación 10 px) → barra de filtros (buscador hasta 320 px + selects + rango de fechas, separación 8–10 px) → tabla en tarjeta con desplazamiento propio y encabezado fijo.

Puntos de quiebre en uso: 1500 px (notebook 1366), 1300, 1200, 950 (celular acostado), 880 y 640 / 560 (celular). La app de Depósitos (`deposito/`) está pensada primero para celular: una columna, botones de 44 px mínimo y filas tocables de 56 px.

**The No-Clip Rule.** Compactar no es esconder (principio 4 de PRODUCT.md): un dato de trabajo no se corta con "…"; el texto largo se parte (`overflow-wrap:anywhere`). La única excepción es el rótulo de un acceso del menú.

## Elevation & Depth

Profundidad por vidrio y sombra larga, no por capas de color. Las superficies son translúcidas sobre el fondo con resplandores; la sombra es ambiental (grande, difusa y oscura), no estructural. El desenfoque de fondo (`backdrop-filter`) se usa en el modo oscuro y se apaga en el claro: allí trababa el dibujo en Chrome.

### Shadow Vocabulary
- **Ambiental** (`box-shadow: 0 8px 32px rgba(0,0,0,.45)`): tarjetas y KPIs en reposo.
- **Ambiental profunda** (`box-shadow: 0 12px 40px rgba(0,0,0,.55)`): KPI al pasar el mouse; tarjetas de la familia Stock.
- **Modal** (`box-shadow: 0 24px 80px rgba(0,0,0,.75)`): ventanas sobre la página.
- **Luz de acento** (`box-shadow: 0 0 14px rgba(14,138,170,.3)` / `0 10px 26px -10px rgba(var(--c),.95)`): botón principal y módulo encendido del menú. Es la única sombra con color.

### Named Rules
**The Still Shadow Rule.** Una sombra nunca se anima en bucle. Lo que titila anima `opacity` o un anillo `::after` con `transform`. Las sombras animadas congelaban la página en modo claro (29/11/2026).

**The Lift Rule.** Al pasar el mouse, botones y tarjetas suben 1–2 px (`translateY`) y se aclaran; no crecen ni cambian de forma.

## Shapes

Esquinas suaves y consistentes por tamaño: el radio crece con la superficie. 7 px para íconos y casillas chicas, 8 px para botones, 9 px para campos, 11 px para los accesos del menú y los botones del celular, 14 px para tarjetas y KPIs, 18 px para modales y 20 px (cápsula) para insignias y estados. Bordes siempre de 1 px con filete translúcido; un borde izquierdo de 2 px en color marca filas con estado (cargada localmente, modificada).

## Components

### Buttons
Precisos y sobrios: vidrio por defecto, color sólo en la acción principal de cada zona.
- **Shape:** esquina suave (8 px; 11 px en celular).
- **Default:** vidrio fuerte, filete, tinta, 12 px semibold, 7 × 14 px de relleno.
- **Primary:** degradé petróleo → cian, texto blanco, luz de acento cian. Uno por zona.
- **Orange:** degradé naranja profundo → naranja, para la acción que mueve mercadería o dinero (nueva orden, recibir).
- **Danger:** rojo al 12 % con borde al 30 % y texto #fca5a5.
- **Hover / Focus:** sube 1 px y aclara; foco con anillo de 2 px `focus-ring`.
- **Celular (Depósitos):** mínimo 44 px de alto (36 px el chico), 15 px de letra en campos.

### Chips (insignias de estado)
- **Style:** cápsula de 20 px, 10–11 px negrita, terna de estado (ver State Triad Rule).
- **State:** pendiente ámbar, atrasado rojo, parcial naranja, recibido verde, modificado petróleo. Las que piden acción urgente ("Sin lote", "Falta COA") titilan con opacidad.

### Cards / Containers
- **Corner Style:** 14 px.
- **Background:** vidrio (blanco al 4 %) con desenfoque de 16 px en oscuro.
- **Shadow Strategy:** ambiental.
- **Border:** filete de 1 px.
- **Internal Padding:** 12–14 px en KPIs; las tablas van a ras.

### KPI
Rótulo en Label (mayúsculas, tinta apagada), valor en Figure con el color de su estado, subtítulo de 11 px. En Stock llevan una barra de 2 px en degradé al pie y un ícono al 35 % arriba a la derecha.

### Inputs / Fields
- **Style:** vidrio fuerte, filete, 9 px de radio, 9 × 12 px de relleno, 13 px, `color-scheme: dark` para que las listas nativas no salgan blancas.
- **Focus:** el borde pasa a señal cian; sin brillo.
- **Select:** opciones sobre noche elevada.

### Tables
Encabezado fijo con relleno petróleo al 15 % y texto en señal cian, Label de 10 px; ordenables con ▲/▼. Filas separadas por filete al 4 %, resaltado blanco al 5 % al pasar. Celdas de 7 × 8–10 px, sin partir línea salvo texto largo; cifras en Mono a la derecha.

### Navigation — "Mando iluminado"
Pestañas de grupo en una cápsula de vidrio (Manrope 800, 13,5 px); el grupo abierto se enciende con el color pleno de su luz y letra noche. Debajo, la fila de módulos del grupo: cada acceso es una caja de vidrio teñida con su luz e ícono en cuadro de 22 px; el módulo abierto se rellena de su color. Grupos de un solo módulo no dibujan fila. Al lado del usuario, el botón de tema (🌙/☀️ + "Modo oscuro / claro").

### Modal
Panel noche elevada en degradé, radio 18 px, sombra modal, encabezado y pie separados por filete; velo negro al 65 %.

### Ticker (eliminado)
La cinta de 32 px con texto que corre bajo el encabezado se sacó de todos los módulos el 01/12/2026 (pedido del usuario). No volver a ponerla: lo accionable va en KPIs o en la portada "Hoy" del Dashboard.

## Do's and Don'ts

### Do:
- **Do** usar los tokens de `sistema.css`. Un `:root` de página sólo define colores propios del módulo (la prueba de integridad lo controla).
- **Do** pintar cada estado con la terna relleno 15 % / borde 30 % / texto claro.
- **Do** poner toda cifra en IBM Plex Mono y alineada a la derecha.
- **Do** probar cada cambio también en modo claro: `tema.js` convierte los colores sueltos, pero un degradé de texto con colores fijos necesita token.
- **Do** dar a todo control táctil de Depósitos al menos 44 px de alto.

### Don't:
- **Don't** animar `box-shadow`, `filter` o `backdrop-filter` en bucle; titilar es `opacity` o `transform`.
- **Don't** usar Syne ni otra familia que no esté en el enlace de fuentes.
- **Don't** usar el gris #5a6a80 para texto nuevo.
- **Don't** cortar con "…" un dato de trabajo.
- **Don't** poner `position:sticky` a la vez en `thead` y en sus `th` (congela el modo claro en Chrome).
- **Don't** usar el naranja como color decorativo o de título.

## Estado actual

Fuera del formato estándar; inventario de la unificación.

**Hecho en la etapa 2 (30/11/2026):**
- `sistema.css` con la paleta clásica y los tres juegos de nombres (`--tl/--teal-l`, `--txt/--text`, `--mut/--muted`, `--bdr/--border`, `--danger/--red`, …) apuntando al mismo valor. Los `:root` de las 20 páginas, `calidad-ui.css` y `movil.css` quedaron sólo con lo propio (Cloro `--agua`, Informes `--coral`, Depósitos `--orange-l` más claro, Calidad su `--ease`).
- Stock, Previsión de Reposición, Informes y Calidad pasaron de la paleta profunda a la clásica.
- Texto apagado `#75869d` en toda la app; los grises sueltos de Traslados e Importaciones pasaron a `var(--muted)`.
- Capas de fondo con una sola numeración: `--bg` noche, `--bg2` elevada, `--bg3` panel.
- Foco visible con teclado (`:focus-visible`, anillo `--focus`) en toda la app.
- El botón de tema queda sólo con ícono cuando el renglón del logo no alcanza, antes de bajar las pestañas.

**Etapa 3 (30/11/2026), Pedidos y Recepción:** piezas compartidas en `sistema.css` (`button.btn-recibir`, `button.btn-quieto`, grupos de OC `tr.oc-ini/.oc-cont/.oc-sigue`, foco de `th[data-sort]`, `.ti-alerta` de la cinta HOY) y en `subatir-app.js` (`SubatirApp.errTxt`, `claseGrupo`, `marcarOrden`, `enlazarRotulos`, y ordenar con Enter/espacio sobre `th[data-sort]`). Indicadores con el mismo criterio en los dos: "Líneas de OC" (no órdenes) y "Por recibir" = pendientes + parciales.

**Etapa 3 completa (30/11/2026):** revisados y ajustados los 15 módulos de Compras y la app de Depósitos. Patrones que quedaron como regla:
- **Sin cinta "HOY"** (texto que corre): se sacó de todos los módulos el 01/12/2026.
- **Un solo botón de color por barra**; en cada renglón sólo la acción que corresponde lleva color (`button.btn-recibir`), el resto `button.btn-quieto` con texto (no íconos sueltos).
- **Nada se corta con "…"**: los nombres pasan de renglón.
- **Indicadores que mienten se van** (promedios de unidades distintas, "Score" que da 100 a todos) y los que piden acción filtran con un clic (`SubatirApp.filtroUrl` para llegar filtrado desde el Dashboard).
- **Una cuenta, un lugar**: coberturas, "por recibir", semanas de stock comparten función.
- **Exportar** agrupado en `details.menu-acc` cuando hay 3 o más formatos.
- **Celular (Depósitos)**: el encabezado no puede desbordar 390px; el botón de tema va sólo con ícono.

**Quedó a propósito como estaba:** el círculo "19 de 36" y las etiquetas sobre los títulos de Cloro, la pestaña Ranking de Proveedores, las etiquetas "01 · …" de Depósitos (decisión del usuario). La cinta de Precios se sacó junto con las demás el 01/12/2026.
