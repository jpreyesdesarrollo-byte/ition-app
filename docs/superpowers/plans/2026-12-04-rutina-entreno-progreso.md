# Rutina, Entrenar y Progreso como el lienzo · plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Pasar a la app el Detalle de la rutina A, Entrenar E2 y Progreso P3 del lienzo, sin perder nada de lo que hoy funciona.

**Architecture:** Cálculos nuevos como funciones puras en `src/domain/` (probadas con Vitest); pantallas en `src/apps/cliente/pantallas/` con piezas en `src/features/`. Nada cambia en la base ni en los repositorios.

**Tech Stack:** React 19, React Router, TanStack Query, Tailwind v4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-rutina-entreno-progreso-design.md`

## Global Constraints

- Piel nueva: fondo `--fondo`, hojas blancas, títulos de pantalla en Jost (`font-display`), Inter el resto, zonas táctiles de 44 px.
- Excepción solo en Entrenar: la serie de ahora en turquesa claro con borde turquesa y el botón principal en el azul de la marca (`bg-marca`).
- Nunca se inventa un dato: sin «vez pasada», sin línea; «Tu mejor mes hasta ahora» solo si es verdad.
- Textos en rioplatense con voseo. Fotos de fondo `decorativa`.
- `npm run verificar` y `npx playwright test` en verde antes de cada commit que se publica.

## Review Focus

1. Ejercicio por tiempo (segundos) o sin peso en Entrenar: la tarjeta abierta muestra segundos y «Sin peso», sin control de kilos.
2. Pausa: con el entrenamiento en pausa no se puede confirmar ni cambiar nada (botones deshabilitados).
3. Corregir una serie hecha: se abre, se edita y queda hecha.
4. Progreso sin historial: el estado inicial de hoy, sin portada con ceros.
5. Detalle de un suelto o de un plan de un día: sin pestañas por día.

---

### Task 1: Cálculos nuevos

**Files:** Create `src/domain/resumen-progreso.ts`, `src/domain/resumen-progreso.test.ts`; Modify `src/domain/sesion-activa.ts` (o archivo nuevo `src/domain/vez-pasada.ts` + test).

**Produces:**
- `vezPasada(historial: readonly SesionActiva[], diaId: Id, ejercicioAsignadoId: Id): ({ carga: number | null; cantidad: number } | null)[] | null` — series de la última sesión completada de ese día de rutina con ese ejercicio (por número de serie); `null` si no hay.
- `resumenDelMes(historial, hoy) => { mes: string; entrenamientos: number; minutos: number; mejorMes: boolean }` — completadas del mes calendario; `mejorMes` si supera a todos los meses anteriores con registros (y hay al menos un mes anterior).
- `semanaDeLaRutina(historial, hoy) => { fecha: FechaISO; marca: 'rutina' | 'otra' | null; hoy: boolean }[]` (lunes a domingo; reusar la lógica de `SemanaCorta`).
- `porSemana(historial, hoy, semanas = 8) => { lunes: FechaISO; etiqueta: string; cantidad: number }[]` — completadas no sueltas por semana, la última es «Esta».

Tests: vez pasada toma la más nueva y respeta el número de serie; sin historial → null; mejor mes verdadero/falso/sin meses previos → falso; semana marca rutina/otra; porSemana cuenta 8 semanas con la última «Esta».

### Task 2: Detalle de la rutina A

**Files:** Modify `src/apps/cliente/pantallas/detalle-rutina.tsx`, `src/features/rutinas/encabezado-rutina.tsx`; Test `detalle-rutina.test.tsx`.

- Encabezado: foto a todo el ancho (`-mx-4`, alto ~400 px) con velo, volver arriba a la izquierda, antetítulo (`Día X de Y` del plan; en sueltos «Del club»), nombre en Jost 46 px, «Tipo · N min · M ejercicios».
- Hoja blanca que sube 28 px sobre la foto con `rounded-t-[28px]`: pestañas por día (`role="tablist"`, cada una un link a `rutaDetalleRutina(asig, dia, fecha)`, `aria-current="page"` en la actual, subrayado turquesa) solo si el plan tiene más de un día y no es suelto; debajo «Plantilla · cuándo · estado» y `ListaEjercicios`.
- Botón fijo negro como hoy.
- Tests: pestañas presentes con 3 días y navegan; ausentes en un suelto.

### Task 3: Entrenar E2

**Files:** Modify `src/apps/cliente/pantallas/entrenamiento-activo.tsx`, `src/features/sesiones/entrenamiento/demostracion.tsx`, `fila-serie.tsx`; Create `src/features/sesiones/entrenamiento/serie-abierta.tsx`; Test `entrenamiento-activo.test.tsx`, `tests/e2e/entrenamiento-activo.spec.ts`.

- Portada: `DemostracionEjercicio` con `variante="portada"` (a todo el ancho, sin esquinas, velo de la marca, `children` encima solo mientras no reproduce). Encima: volver, barra de avance (misma `progressbar` «Series completadas»), pausa, opciones; abajo «Torso · ejercicio 1 de 6», nombre en Jost, objetivo «4 series · 8–12 repeticiones · 90 s de descanso» y «Técnica».
- Hoja blanca con las series (`ol` «Series de …», cada `li` con el mismo `aria-label` de hoy):
  - abierta (por defecto la de ahora; tocar otra la abre): `SerieAbierta`, fondo `bg-[#E4F0F2]` borde turquesa, «Serie N · ahora» (o «· hecha»), «La vez pasada: 40 × 9» si hay, controles grandes de kilos (− / campo / + de a 2,5 kg; «Sin peso» si no lleva) y repeticiones o segundos (mismos nombres accesibles de hoy).
  - cerradas: una línea «Serie N · 42,5 kg × 10» con el tilde («Volver a dejarla pendiente») o el círculo vacío; la línea entera es un botón «Abrir serie N».
- Descanso: `TarjetaDescanso` como hoy; sin descanso, franja turquesa clara «Después, N s de descanso».
- Barra de abajo: botón «Ejercicios» (ícono) y el principal en `bg-marca`: «Hice la serie N» (confirma la abierta si está pendiente, si no la próxima pendiente); sin pendientes, «Siguiente ejercicio» / «Finalizar». Debajo de las series, link «Pasar al siguiente ejercicio» mientras queden pendientes.
- Tests de pantalla actualizados a los nuevos botones; agregar: vez pasada visible con historial; ejercicio sin peso sin kilos; en pausa el principal deshabilitado.

### Task 4: Progreso P3

**Files:** Modify `src/apps/cliente/pantallas/progreso.tsx`; Create `src/features/progreso/portada-progreso.tsx`; Test `progreso.test.tsx`, `tests/e2e/progreso.spec.ts`.

- Portada (solo con historial): foto con velo de la marca a todo el ancho, `h1` «Progreso», mes en mayúsculas, título («Tu mejor mes hasta ahora» o «N entrenamientos en <mes>»), tres cifras de vidrio (entrenamientos, minutos, semanas seguidas con `rachaSemanas`).
- Hoja blanca: «Esta semana» (L–D con tilde; «X de meta» con `metaSemanal` de la rutina principal, «meta cumplida» si llega), barras «Por semana» con línea de la meta, «Últimos» (3 sesiones: foto de la categoría, nombre, cuándo, esfuerzo, minutos; cada una abre su resumen).
- «Más detalle»: el período, las pestañas y las vistas de hoy, sin cambios.
- Tests: portada con mejor mes; sin historial no hay portada; «Más detalle» conserva las pestañas.

### Task 5: Cierre

- CLAUDE.md (reglas: la excepción de Entrenar; sección nueva con lo hecho), pruebas e2e de piel/inicio que toquen estas pantallas, `npm run verificar`, `npx playwright test`, commit y push.
