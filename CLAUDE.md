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

## Verificar antes de cada commit

`npm run verificar` (tipos, lint, pruebas y build) y `npm run test:e2e`.
