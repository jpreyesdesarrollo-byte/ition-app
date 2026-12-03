# ITION · app del socio

App para el celular del socio de ITION Fitness Club: ve la rutina que su
entrenador le arma en el panel web (`jpreyesdesarrollo-byte/app-ition`),
la entrena serie por serie y entra al club con su QR. La publica ITION en las
tiendas con su cuenta. Es el primer gimnasio de un producto que AutomatIA va a
revender: la marca (nombre, logo, color) sale de un solo lugar.

Nació el 01/12/2026 como copia de `jpreyesdesarrollo-byte/personal-trainers`
(la app del alumno). Personal Trainers sigue aparte; juntar las dos copias
queda para más adelante. Diseño y plan en `docs/superpowers/`.

## Reglas de diseño (Juan Pablo)

- Fondo blanco puro. Nada de fondos ni recuadros grises, pills ni bloques de
  color relleno. Separaciones con líneas finas.
- Botones discretos (44 px), de la misma altura cuando van juntos, nunca dos
  apilados.
- El color del gimnasio solo en la acción principal. Rojo para lo vencido.
- Íconos de lucide-react con el mismo grosor. Espaciado en múltiplos de 4/8.
  Zonas táctiles de 44 px como mínimo. Respeto del área segura del celular.
- Que no parezca hecho con IA: sin íconos en cuadraditos de color, sin
  etiquetas pastel, sin tarjetas dentro de tarjetas.

## Marca

`src/core/theme/marca.ts` y el bloque `:root` de `src/core/theme/estilos.css`.
Ninguna pantalla define colores propios.

## Datos

Por ahora solo modo demostración (`VITE_APP_MODO=demo`). Lo siguiente es
conectarla a la base de ITION: `mi_app()`, `mi_qr()`, `registrar_mi_sesion`
(ver `CLAUDE.md` del panel).

## Planes y entrenamientos sueltos (02/12/2026)

El socio sigue la rutina de su profe. Sin profe o sin rutina, elige un plan
precargado (`/cliente/elegir-plan`: días por semana → planes → detalle) y en
Inicio le toca el día que sigue al último que registró. Cualquiera puede
hacer un entrenamiento suelto (`/cliente/sueltos`): se entrena con el mismo
detalle y la misma sesión (asignación `suelto:<id>`), queda en Progreso y no
marca el día del plan.
- `src/features/catalogo/`: tipos del catálogo y conversión a rutina
  (`convertir.ts`), `proximoDia`, repositorio y hooks. Base real: `mi_app()` →
  `catalogo`, `elegir_mi_plan`, `registrar_mi_sesion` con `suelto` (0027 del panel).
- Demo: `src/demo/catalogo.json` sale del panel con `npm run catalogo`. El
  plan elegido queda en el dispositivo. `?escenario=sin-rutina` (o el link del
  Perfil de demostración) muestra un socio sin profe.

## Inicio (rediseño 02/12/2026)

Según la referencia de Juan Pablo: semana con tilde (hecho) y punto
(programado), «Entrenamiento de hoy» (o del día elegido) con título grande,
«tipo · minutos · ejercicios», foto 2,1:1 y «Ver rutina» a todo el ancho;
debajo, «Cambiar entrenamiento por hoy» (solo hoy: sueltos, o con plan propio
otro día del plan). «Mi programa» en filas con ícono.

## Verificar antes de cada commit

`npm run verificar` (tipos, lint, pruebas y build) y `npm run test:e2e`.
