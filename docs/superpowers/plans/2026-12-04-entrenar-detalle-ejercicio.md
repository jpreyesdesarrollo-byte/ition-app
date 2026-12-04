# Entrenar R3, Más detalle M3 y ficha F1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Llevar Entrenar › Rutinas, Progreso › Más detalle y la ficha del ejercicio a la piel con fotos (lienzo R3, M3, F1) sin cambiar qué hacen.

**Architecture:** Lógica pura nueva en `domain/progreso.ts` (récords) y `features/biblioteca` (cortas, foto por zona, dónde está un ejercicio en tu rutina); las pantallas la usan. Una sola pieza visual nueva, `TarjetaFoto` (foto + velo + texto abajo), compartida por las tres pantallas.

**Tech Stack:** React 19, React Router, TanStack Query, Tailwind v4, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-entrenar-detalle-ejercicio-design.md`

## Global Constraints

- Piel: fondo `bg-fondo`, hojas `bg-superficie` con `border-linea`, lo elegido en turquesa (`marca-elegido`) con borde o subrayado, nunca relleno; títulos en `font-display` (Jost).
- Botón sobre foto: pastilla blanca; el resto del lenguaje como `EncabezadoRutina` (velo `rgb(8_20_24/…)`, texto blanco).
- Fotos de fondo `decorativa` (sin alt) cuando el texto encima ya las nombra.
- Sin íconos en cuadraditos de color, sin etiquetas pastel, sin tarjetas dentro de tarjetas.
- Zonas táctiles ≥ 44 px. Features no importan `@/demo`.
- Nada inventado: sin dato, no se muestra.
- Verificar: `npm run verificar` y `npx playwright test`.

## Review Focus

- Buscar con texto o elegir zona debe esconder «Cortas, para hoy» y dejar la lista filtrada (test en Task 2).
- Rutina con días fijos: la tira marca el próximo día fijo, no «Sigue» (test en Task 2).
- Progreso con un solo registro de un ejercicio: la tarjeta no inventa «Subió/Bajó» (test en Task 3).
- Récord: un ejercicio sin registros anteriores al período no es récord (test en Task 1).
- Ficha de un ejercicio que no está en tu rutina: no aparece «Está en tu rutina» (test en Task 4).

---

### Task 1: Lógica pura (récords, cortas, foto de zona, en tu rutina)

**Files:**
- Modify: `src/domain/progreso.ts`, `src/domain/progreso.test.ts`
- Create: `src/features/biblioteca/destacadas.ts`, `src/features/biblioteca/destacadas.test.ts`

**Interfaces — Produces:**
- `recordsDelPeriodo(sesiones: readonly SesionActiva[], rango: Rango): RecordPeriodo[]` con `RecordPeriodo = { clave: string; nombre: string; claveFoto: string | null; unidad: UnidadProgreso; valor: number; fecha: FechaISO; anterior: number }`. Récord = mejor marca en el rango > mejor marca de todas las sesiones completadas antes de `rango.desde` (misma clave de `evolucionesDeFuerza`). `fecha` = primer día del rango en que se alcanzó `valor`. Orden: fecha más nueva primero.
- `cortasDelClub<T extends { minutos?: number | null }>(sueltos: readonly T[], maxMinutos = 30, cuantas = 6): T[]` — con minutos ≤ max, de menor a mayor (estable).
- `claveFotoDeZona(ejercicios: readonly { grupo: string; media: string | null }[], zona: Zona): string | null` — `media` del primer ejercicio de esa zona que tenga.
- `enTuRutina(a: AsignacionRutina, nombre: string): { diaId: Id; diaNombre: string; numero: number; total: number; item: EjercicioAsignado } | null` — compara nombres sin tildes ni mayúsculas; el primer día que lo tenga.

- [ ] **Step 1: tests** — en `progreso.test.ts`: `recordsDelPeriodo` devuelve banca 65 kg (antes 60) cuando hay 60 antes del rango y 55/65 dentro; no devuelve nada si no hay sesiones antes del rango; no devuelve si el máximo del rango iguala al anterior. En `destacadas.test.ts`: `cortasDelClub` filtra > 30 y ordena (`[45,20,30,15]` → `[15,20,30]`), corta en 6; `claveFotoDeZona` salta los sin media; `enTuRutina` encuentra «press de BANCA» en Torso con `numero`/`total` y devuelve null para «Battle ropes».
- [ ] **Step 2:** `npx vitest run src/domain/progreso.test.ts src/features/biblioteca/destacadas.test.ts` → FAIL (no existen).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** mismo comando → PASS.
- [ ] **Step 5:** commit «Lógica para récords, rutinas cortas, foto por zona y dónde está un ejercicio en tu rutina».

### Task 2: Entrenar › Rutinas como R3

**Files:**
- Create: `src/features/imagenes/tarjeta-foto.tsx`
- Modify: `src/apps/cliente/pantallas/entrenamientos.tsx`, `src/apps/cliente/pantallas/entrenar.test.tsx`

**Interfaces:**
- Produces: `TarjetaFoto({ claveFoto?: string | null; categoria?: CategoriaEntrenamiento | null; className?: string; atenuada?: boolean; children })` — foto del ejercicio (`useFotoDeEjercicio`) o, sin ella, la de la categoría (`FotoDeEntrenamiento`), velo de abajo, `children` abajo a la izquierda en blanco. Redondeo y tamaño los pone `className`.
- Consumes: `cortasDelClub`, `claveFotoDeZona` (Task 1), `useEjercicios`.

- [ ] **Step 1: tests** (reemplazan los de chips):
  - «Tu rutina» es una lista `Días de la rutina` de links; el que sigue va primero y su nombre accesible empieza con «Te sigue»; los hechos dicen «Hecho»; hay un link «Empezar» al detalle del que sigue.
  - Los círculos de zona son botones `aria-pressed` con nombre «Glúteos, 4 rutinas»; tocar uno filtra «Del club» y esconde la región «Cortas, para hoy»; tocar otra vez la vuelve a mostrar.
  - Escribir en el buscador esconde «Cortas, para hoy».
  - «Cortas, para hoy» tiene ≤ 6 links y todos dicen «… min» con ≤ 30.
  - Días fijos: la primera tarjeta dice «Te toca el …» y aparece «Con días fijos».
  - Se mantienen: buscador sin tildes, «cola», «ABDOMINALES», sin rutina → «Elegí tu plan», link «Historial».
- [ ] **Step 2:** `npx vitest run src/apps/cliente/pantallas/entrenar.test.tsx` → FAIL.
- [ ] **Step 3:** implementar. Orden de las tarjetas: la que sigue (o la que toca) primero, después el resto en su orden. Tarjeta que sigue 236 px de ancho, las otras 150 px, alto 250; tira con `overflow-x-auto` y `-mx-4 px-4`. Foto de cada día: `claveFoto` del primer ejercicio con foto, si no la categoría del día. Círculos 68 px con foto (`MiniaturaEjercicio` redonda) y borde turquesa si está elegido. «Del club» con `MiniaturaEjercicio` del primer ejercicio de cada suelto.
- [ ] **Step 4:** mismo comando → PASS; `npx tsc -b` limpio.
- [ ] **Step 5:** commit «Entrenar › Rutinas como el lienzo R3: días en fotos, zonas en círculos y las cortas del club».

### Task 3: Más detalle como M3

**Files:**
- Modify: `src/features/progreso/vista-fuerza.tsx`, `src/features/progreso/componentes.tsx` (pestañas y período), `src/apps/cliente/pantallas/progreso.tsx`, `src/apps/cliente/pantallas/progreso.test.tsx`

**Interfaces — Consumes:** `recordsDelPeriodo` (Task 1), `TarjetaFoto` (Task 2), `variacionDe`, `evolucionesDeFuerza`.

- [ ] **Step 1: tests** (reemplazan «indicadores y avances» y «tocar un avance»):
  - Fuerza muestra una lista `Ejercicios` de botones `aria-pressed`; el elegido es Press de banca; su tarjeta dice «65 kg» y «Subió 10 kg».
  - Tocar «Remo con mancuerna» lo elige: la región del gráfico se llama «Remo con mancuerna» y la dirección guarda el ejercicio.
  - La región del gráfico muestra el % (18,2) y la tabla del gráfico tiene 4 filas.
  - «Récords del período» lista Press de banca 65 kg cuando hubo 55 antes del rango; sin historia previa no aparece la sección.
  - Un solo registro: la tarjeta no dice «Subió» ni «Bajó» y el gráfico pide un registro más.
  - Constancia y rendimiento siguen pasando como hoy.
- [ ] **Step 2:** `npx vitest run src/apps/cliente/pantallas/progreso.test.tsx` → FAIL.
- [ ] **Step 3:** implementar. Tarjeta 150 × 176 con foto (`claveFoto` del ejercicio), nombre, valor actual en Jost y «Subió/Bajó/Igual X» (sin texto con menos de dos registros). Gráfico en hoja blanca `rounded-[20px]` con título = nombre del ejercicio y el % a la derecha (rojo si baja, turquesa si sube). Sale `SelectorEjercicio`, los indicadores y `Avances`. Pestañas de Más detalle subrayadas en turquesa; período en pastilla blanca.
- [ ] **Step 4:** mismo comando → PASS.
- [ ] **Step 5:** commit «Progreso › Más detalle como el lienzo M3: un ejercicio por tarjeta, el gráfico y los récords».

### Task 4: Ficha del ejercicio como F1

**Files:**
- Modify: `src/apps/cliente/pantallas/ejercicio.tsx`, `src/apps/cliente/pantallas/entrenar.test.tsx` (describe Ejercicios)

**Interfaces — Consumes:** `enTuRutina` (Task 1), `TarjetaFoto` (Task 2), `DemostracionEjercicio` con `portada`, `useAsignacionesDelCliente`, `programasEnCurso`.

- [ ] **Step 1: tests:**
  - La ficha de Press de banca tiene h1 en la foto, una lista de datos con «Zona», «Equipo», «Nivel», la lista «Cómo se hace», y un link «Está en tu rutina» que va al detalle de Torso con «Día 2 de 3» y las series.
  - La ficha de Battle ropes no tiene «Está en tu rutina» y muestra la región «Otros de cardio» con 3 links.
  - Se mantiene «un ejercicio que no existe lo dice».
- [ ] **Step 2:** `npx vitest run src/apps/cliente/pantallas/entrenar.test.tsx` → FAIL.
- [ ] **Step 3:** implementar. La pantalla deja `PantallaSimple` por un contenedor propio igual pero sin el botón volver arriba: el volver va en la `barra` de la portada (círculo con borde blanco). `encima`: antetítulo «{Zona}» en mayúsculas finas y el nombre en Jost 46 px. Hoja blanca que sube 28 px sobre la foto con: datos en fila (Zona, También, Equipo, Nivel; los que falten no van), «Cómo se hace» con números Jost turquesa, «A tener en cuenta», «Está en tu rutina» (foto, día, «4 series de 30 s · 45 s de descanso»), «Otros de {zona}» en `TarjetaFoto` 150 × 170 que se deslizan.
- [ ] **Step 4:** mismo comando → PASS.
- [ ] **Step 5:** commit «Ficha del ejercicio como el lienzo F1: foto a todo el ancho, datos en fila y en tu rutina».

### Task 5: E2E, notas y verificación

**Files:** `tests/e2e/bibliotecas.spec.ts`, `tests/e2e/progreso.spec.ts`, `CLAUDE.md`

- [ ] Ajustar los e2e que nombraban chips, selector de ejercicio o avances a lo nuevo; sumar «sin desbordar» para la tira de días y las tarjetas de ejercicios.
- [ ] `CLAUDE.md`: sección «Entrenar, Más detalle y la ficha como el lienzo (04/12/2026)».
- [ ] `npm run verificar` → todo verde; `npx playwright test` → sin fallas nuevas.
- [ ] Commit y push.
