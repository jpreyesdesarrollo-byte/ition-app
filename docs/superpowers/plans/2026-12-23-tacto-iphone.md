# Tacto de iPhone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app, abierta desde el ícono del iPhone, se sienta nativa: volver deslizando, transiciones, vibraciones con criterio, botones parejos, sin señales de web, esqueletos con forma y tirar para actualizar.

**Architecture:** Todo lo reutilizable vive en `src/core/tacto/` y en un Swift propio del proyecto de iPhone. Las vibraciones se disparan con `data-tacto` y un único escucha de clics; las transiciones son animaciones de entrada por clase según el tipo de navegación (sin API de View Transitions, que en la vista web del iPhone es despareja); el gesto de volver es el nativo de WKWebView, apagable desde JS con un complemento propio.

**Tech Stack:** React 19, React Router 7, Tailwind v4, Capacitor 9 (Haptics), Swift, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-tacto-iphone-design.md`

## Global Constraints

- No cambia ningún diseño elegido (colores, pantallas, barra).
- Nada de componentes nativos de terceros.
- «Reducir movimiento» apaga las transiciones.
- Nada en `src/core/tacto/` lee la marca ni datos de ITION.
- Las vibraciones en la web no hacen nada.
- Verificar antes de cada commit: `npm run verificar` y `npm run test:e2e`.

## Review Focus

1. Un `transform` que queda puesto en un contenedor rompe los `position: fixed` de adentro (botón de abajo del detalle, fondo con foto): la animación de entrada no puede dejar `transform` al terminar.
2. Cambiar de día en el detalle (navegación con `replace`) no tiene que animar.
3. El gesto de volver no puede quedar apagado al salir del entrenamiento o del ingreso.
4. Tirar para actualizar no puede dispararse si la página no está arriba de todo.
5. La regla del botón que se achica no puede alcanzar a los botones deshabilitados.

---

### Task 1: Vibraciones con criterio

**Files:**
- Create: `src/core/tacto/vibrar.ts`, `src/core/tacto/vibrar.test.ts`
- Modify: `src/lib/nativo.ts` (sumar `'error'` a `vibrar`), `src/main.tsx`, `src/core/ui/barra-inferior.tsx`, `src/features/biblioteca/pantalla-paso.tsx`, `src/core/auth/pagina-ingreso.tsx`, `src/apps/cliente/pantallas/elegir-plan.tsx`, `src/apps/cliente/pantallas/entrenamientos.tsx`, `src/apps/cliente/pantallas/detalle-rutina.tsx`, `src/features/ejercicios/ficha-ejercicio.tsx`

**Interfaces:**
- Produces: `type Tacto = 'seleccion' | 'confirmacion' | 'error'`; `tocar(t: Tacto): Promise<void>` (seleccion → `vibrar('suave')`, confirmacion → `vibrar('exito')`, error → `vibrar('error')`); `instalarTacto(raiz?: Document): () => void` (escucha clics; el `closest('[data-tacto]')` habilitado dispara `tocar` con su valor; devuelve cómo sacarlo).

- [ ] Prueba `vibrar.test.ts` (con `vi.mock('@/lib/nativo')`): `tocar('seleccion')` llama `vibrar('suave')`; `tocar('confirmacion')` → `'exito'`; `tocar('error')` → `'error'`; tras `instalarTacto()`, un clic en un hijo de `<button data-tacto="seleccion">` vibra `'suave'`; uno en `<button disabled data-tacto="seleccion">` no vibra; un valor desconocido no vibra; después de llamar la función devuelta, no vibra más.
- [ ] Verla fallar: `npx vitest run src/core/tacto/vibrar.test.ts`.
- [ ] Implementar y llamar `instalarTacto()` en `main.tsx`.
- [ ] Marcar `data-tacto="seleccion"` en: los NavLink de la barra, las opciones de `PantallaPaso`, los días de `CuantosDias`, las pastillas de días del detalle, flechas y miniaturas de la ficha. Llamar `tocar('confirmacion')` cuando el código es correcto y al elegir el plan; `tocar('error')` cuando el código es incorrecto o elegir el plan falla.
- [ ] Pruebas pasan; commit.

### Task 2: Transiciones entre pantallas

**Files:**
- Create: `src/core/tacto/entrada.ts`, `src/core/tacto/entrada.test.ts`, `src/core/tacto/pantalla-animada.tsx`
- Modify: `src/core/theme/estilos.css` (keyframes y utilidades), `src/apps/cliente/layout-cliente.tsx`, `src/apps/cliente/con-sincronizacion.tsx`

**Interfaces:**
- Produces: `type Entrada = 'adelante' | 'atras' | 'fundido' | 'ninguna'`; `tipoDeEntrada(p: { navegacion: 'PUSH' | 'POP' | 'REPLACE'; aPestana: boolean; reducido: boolean }): Entrada`; `PantallaAnimada({ clave, aPestana, children })` (div con `key={clave}` y la clase de la entrada; usa `useNavigationType` y `matchMedia('(prefers-reduced-motion: reduce)')`).

- [ ] Prueba `entrada.test.ts`: PUSH a una pantalla de una tarea → `'adelante'`; PUSH a una pestaña → `'fundido'`; POP → `'atras'`; REPLACE → `'ninguna'`; `reducido: true` → `'ninguna'` en los cuatro.
- [ ] Verla fallar, implementar.
- [ ] CSS: `entrar-adelante` (desde 28 px a la derecha y opacidad 0, 300 ms), `entrar-atras` (opacidad, 200 ms), `entrar-fundido` (opacidad, 180 ms), con `animation-fill-mode: backwards` (Review Focus 1).
- [ ] `LayoutCliente`: el Outlet adentro de `PantallaAnimada clave={pathname} aPestana`. `ConSincronizacion`: `PantallaAnimada` solo para las rutas de una tarea (fuera de `/cliente`, `/cliente/entrenamientos…`, `/cliente/progreso`, `/cliente/acceso`, `/cliente/perfil`), con `clave` = pathname; para las demás, el Outlet tal cual (la barra no se vuelve a montar).
- [ ] Prueba de pantalla: ir de Inicio al detalle pone `data-entrada="adelante"` en el contenedor; cambiar de día (replace) pone `"ninguna"`.
- [ ] Pruebas pasan; commit.

### Task 3: Botones parejos y sin señales de web

**Files:**
- Modify: `src/core/theme/estilos.css`

- [ ] En la capa base: `a, button, [role=button], summary` con `transition: transform 140ms, opacity 140ms` y `:active` (no `:disabled`, no `[aria-disabled=true]`, no `[data-sin-toque]`) a `scale(.97)`; `body` con `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`; `input, textarea, [contenteditable]` con `user-select: text`; `img` con `-webkit-user-drag: none`; `html` con `touch-action: manipulation`.
- [ ] e2e completos pasan; commit.

### Task 4: Volver deslizando en el iPhone

**Files:**
- Create: `ios/App/App/VistaTacto.swift` (subclase de `CAPBridgeViewController` y el complemento `GestoVolver`), `src/core/tacto/gesto-volver.ts`, `src/core/tacto/gesto-volver.test.ts`
- Modify: `ios/App/App/CapacitorView.swift`, `ios/App/App.xcodeproj/project.pbxproj`, `src/apps/cliente/pantallas/entrenamiento-activo.tsx`, `src/core/auth/pagina-ingreso.tsx`

**Interfaces:**
- Produces (Swift): en `capacitorDidLoad()`, `webView?.allowsBackForwardNavigationGestures = true` y registrar `GestoVolver` (método `permitir({ activo: Bool })`, en el hilo principal).
- Produces (JS): `permitirGestoVolver(activo: boolean): Promise<void>` (en la web no hace nada; errores callados); `useSinGestoVolver(): void` (lo apaga al montar y lo vuelve a prender al desmontar).

- [ ] Prueba: con `esApp` en `true` y el complemento simulado, montar y desmontar un componente con `useSinGestoVolver` llama `permitir({ activo: false })` y después `permitir({ activo: true })` (Review Focus 3); con `esApp` en `false`, no llama nada.
- [ ] Verla fallar, implementar; usar el gancho en el entrenamiento activo y en la página de ingreso.
- [ ] El archivo Swift entra al proyecto de Xcode (grupo App y fase de compilación); la compilación para el simulador en GitHub pasa.
- [ ] Commit.

### Task 5: Esqueletos con la forma de la pantalla

**Files:**
- Create: `src/core/tacto/esqueletos.tsx`
- Modify: `src/apps/cliente/pantallas/inicio.tsx`, `entrenamientos.tsx`, `progreso.tsx`, `detalle-rutina.tsx`

**Interfaces:**
- Produces: `EsqueletoInicio`, `EsqueletoEntrenar`, `EsqueletoProgreso`, `EsqueletoDetalle` (componentes sin props, hechos con `Esqueleto` de `core/ui/estados`, que se pasan como `children` de `EstadoCarga`).

- [ ] Prueba de Inicio: mientras carga, el `status` «Cargando tu semana» contiene la forma de la portada (`data-esqueleto="portada"`).
- [ ] Implementar y usar en las cuatro pantallas; pruebas pasan; commit.

### Task 6: Tirar para actualizar en Inicio

**Files:**
- Create: `src/core/tacto/tirar-para-actualizar.tsx`, `src/core/tacto/tirar-para-actualizar.test.tsx`
- Modify: `src/apps/cliente/pantallas/inicio.tsx`

**Interfaces:**
- Produces: `TirarParaActualizar({ alActualizar: () => Promise<unknown>, children })`; umbral 64 px (con resistencia, el indicador llega a 80 px como mucho); al pasar el umbral `tocar('seleccion')` una vez; al soltar pasado el umbral llama `alActualizar` y muestra el indicador hasta que termina.

- [ ] Prueba: con `scrollY` 0, `touchStart` en y=0, `touchMove` a y=120, `touchEnd` → llama `alActualizar` una vez y vibra una vez; con `touchMove` a y=30 no llama; con `scrollY` 200 no llama (Review Focus 4).
- [ ] Verla fallar, implementar; en Inicio envolver el contenido y actualizar con `queryClient.invalidateQueries()`.
- [ ] Pruebas pasan; commit.

### Task 7: Cerrar

- [ ] Sección en `CLAUDE.md`: qué hay en `src/core/tacto/`, el Swift, cómo se usa (`data-tacto`, `PantallaAnimada`, `useSinGestoVolver`, esqueletos, `TirarParaActualizar`) y qué copiar a una app nueva.
- [ ] `npm run verificar` y `npm run test:e2e`; commit, push y compilación a TestFlight.
