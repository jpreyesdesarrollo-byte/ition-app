# App del socio de ITION y panel en celular · plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar para la reunión del 02/12 la app del socio de ITION (copiada de Personal Trainers y terminada con diseño profesional), publicada para abrir desde el celular, el panel `app-ition` acomodado al celular sin cambiar su estilo y un guion de la reunión.

**Architecture:** `ition-app` arranca como copia del proyecto `personal-trainers` (Vite + React + TS, modo demostración con datos locales). Se le cambia la marca por tokens, se recorta a las pantallas del socio y se suma Acceso con QR. El panel `app-ition` solo recibe ajustes de diseño responsivo en cuatro pantallas.

**Tech Stack:** Vite, React 19, TypeScript strict, Tailwind v4, React Router 7, TanStack Query, Vitest, Playwright, lucide-react; `qrcode` (nuevo) para dibujar el QR.

**Spec:** `docs/superpowers/specs/2026-12-01-app-socio-ition-design.md`

## Global Constraints

- Fondo blanco puro; nada de fondos ni recuadros grises, pills o bloques de color relleno.
- Separaciones con líneas finas (`--linea`).
- Botones discretos (alto 44 px), de la misma altura cuando van juntos, nunca dos apilados.
- El color del gimnasio solo en la acción principal: ITION `#087F91`. Rojo para lo vencido.
- Íconos: solo lucide-react, `strokeWidth` 1.75 (activo 2). Espaciado en múltiplos de 4/8. Zonas táctiles ≥ 44 px.
- Datos de demostración marcados como tales. Ninguna pantalla simula que algo funcionó.
- Registro rioplatense con voseo; el problema es el proceso, nunca la persona.
- Panel `app-ition`: no cambia colores, tipografía, tarjetas ni encabezados; antes de cada commit `npm run build`, `npm test`, `npm run test:db`.

## Review Focus

- Celular de 375 px de ancho: nada se corta ni hace scroll horizontal (app y panel). → captura a 375 en las Tasks 4 y 5.
- QR al cruzar la ventana de 30 s: el código cambia y la cuenta vuelve a 30. → test en Task 3.
- Abrir la app publicada como página suelta (ruteo con `#`, base relativa): las fotos y videos cargan. → verificación en Task 6.
- Tema oscuro del sistema: los tokens nuevos se ven en oscuro. → captura en Task 4.
- Panel en tablet (768 px): las cuatro pantallas no quedan en el formato celular ni rompen. → captura en Task 5.

---

### Task 1: Base de `ition-app` desde Personal Trainers

**Files:**
- Create: todo el árbol de `personal-trainers` salvo `.git`, `node_modules`, `dist*`, `supabase/` y `docs/` propios de PT.
- Modify: `package.json` (`"name": "ition-app"`), `index.html` (`<title>ITION</title>`), `CLAUDE.md` (nuevo, del proyecto ITION: origen, reglas de diseño de este plan, qué falta).

- [ ] Copiar con `rsync` y ajustar nombre y título.
- [ ] `npm ci && npm run verificar` → typecheck, lint, test y build pasan como en PT.
- [ ] Commit: «Base de la app del socio: copia de Personal Trainers».

### Task 2: Marca ITION y tokens sin grises

**Files:**
- Modify: `src/core/theme/marca.ts` (`nombre: 'ITION'`, `nombreCompleto: 'ITION Fitness Club'`), `src/core/theme/estilos.css` (bloques `:root` y oscuro), `public/favicon.svg`.
- Modify: componentes que usan `bg-tarjeta`, `bg-tarjeta-fuerte`, `bg-activo-suave`, `bg-superficie-hundida` como relleno (35 archivos según `grep`): pasan a fondo blanco con `border-linea`, o sin borde si ya están separados por línea.

**Valores:** `--accion: #087F91`, `--accion-hover: #07566D`, `--tarjeta: #ffffff`, `--tarjeta-fuerte: #ffffff`, `--activo: #111111`, `--activo-suave: transparent`, `--activo-borde: var(--linea-fuerte)`, `--grafico: #111111`, `--alto-boton: 2.75rem`. En oscuro, `--accion: #2BB3C6` (contraste ≥ 4.5:1 sobre `#0e0e0e`).

- [ ] Cambiar tokens y reemplazar rellenos grises.
- [ ] `npm run verificar` pasa; los tests de Playwright que buscan textos siguen pasando (`npm run test:e2e`).
- [ ] Commit: «Marca ITION y fondos blancos».

### Task 3: Acceso con QR

**Files:**
- Create: `src/domain/acceso.ts`, `src/domain/acceso.test.ts`, `src/apps/cliente/pantallas/acceso.tsx`.
- Modify: `src/apps/raiz.tsx` (ruta `/cliente/acceso`), `src/apps/cliente/rutas.ts` (`rutaAcceso()`), `src/apps/cliente/layout-cliente.tsx` (barra: Inicio, Entrenamientos, Acceso, Progreso, Perfil), `package.json` (`qrcode`).

**Interfaces:**
- Produces: `ventanaQr(instanteMs: number): { ventana: number; segundosRestantes: number }` con ventanas de 30 s; `codigoQrDemo(credencial: string, ventana: number): string` con formato `ITION1.<credencial>.<ventana>.DEMO` (mismo prefijo que valida el panel, firma marcada DEMO para que nunca pase por una real).

- [ ] Test: `ventanaQr(0)` → `{ ventana: 0, segundosRestantes: 30 }`; `ventanaQr(29_999)` → `{ ventana: 0, segundosRestantes: 1 }`; `ventanaQr(30_000)` → `{ ventana: 1, segundosRestantes: 30 }`; `codigoQrDemo('abc', 7)` → `'ITION1.abc.7.DEMO'`.
- [ ] Correr y ver que falla; implementar; correr y ver que pasa.
- [ ] Pantalla: QR en SVG (`qrcode.toString(..., { type: 'svg' })`), barra fina de cuenta regresiva, cuota «Al día hasta …» con punto y texto, sede y último ingreso; aviso «Demostración: este QR no abre la puerta».
- [ ] Commit: «Acceso con QR (demostración)».

### Task 4: Recorte al socio y pasada de terminación

**Files:**
- Modify: `src/apps/raiz.tsx` (sin rutas de entrenador; `/` va a `/cliente`), `inicio.tsx`, `detalle-rutina.tsx`, `entrenamiento-activo.tsx`, `features/sesiones/entrenamiento/fila-serie.tsx`, `progreso.tsx`, `features/progreso/*`, `core/ui/segmentado.tsx` (pestañas de texto con raya), `core/ui/boton.tsx`, `perfil.tsx`, `core/ui/barra-inferior.tsx` (`strokeWidth` 1.75/2).
- Test: `tests/e2e/*.spec.ts` se ajustan solo donde cambia un texto o un rol.

- [ ] Capturas «antes» a 390 px de las seis pantallas.
- [ ] Aplicar las reglas globales pantalla por pantalla.
- [ ] Capturas «después» a 390 y 375 px, y una en tema oscuro.
- [ ] `npm run verificar` y `npm run test:e2e` pasan.
- [ ] Commit: «Terminación profesional de las pantallas del socio».

### Task 5: Panel `app-ition` en celular

**Files:**
- Modify: `src/features/hoy/hoy-page.tsx`, `src/features/hoy/tarjetas.tsx`, `src/features/socios/socios-page.tsx`, `src/features/cobros/cobros-page.tsx`, `src/features/recepcion/recepcion-page.tsx`, `src/components/app-layout.tsx` (solo comportamiento por debajo de `md`).

- [ ] Capturas «antes» a 390 px.
- [ ] Debajo de `md`: encabezado de página compacto (sin la foto alta), cifras en grilla de 2, listas en filas en vez de tarjetas apiladas, acciones en una fila. Desde `md` hacia arriba, nada cambia.
- [ ] Capturas «después» a 375, 390 y 768 px; la de 1440 igual a la de antes.
- [ ] `npm run build && npm test && npm run test:db` pasan.
- [ ] Commit y push a `main`: «Panel: Hoy, Socios, Cobros y Recepción en celular».

### Task 6: Publicación

- [ ] Revisar si `app-ition` e `ition-app` publican solos en Cloudflare (pista: comentarios de commit del bot, archivo `wrangler.jsonc`, workflows).
- [ ] Si no: `npm run build:pagina` y publicar `dist-pagina/` como página privada de Claude (`publish_files`), una para la app; el panel, igual con su build en modo demo si se puede servir como página suelta.
- [ ] Abrir cada dirección a 390 px y verificar fotos, videos y navegación.

### Task 7: Guion de la reunión

- [ ] Doc «ITION · reunión 02/12»: qué mostrar en qué orden (panel en compu, panel en celular, app del socio con QR), qué cambió desde la última vez, y hasta cinco preguntas: cuenta con que está publicada su app actual; módulos del panel a prender; textos de los mensajes automáticos; reglas de arranque (días sin venir 14, aviso de vencimiento 7); quién carga las rutinas.

### Task 8: Revisión final

- [ ] Recorrer las direcciones publicadas a 390 px y en compu; comparar capturas antes/después; confirmar que las pruebas pasan en los dos repos.
