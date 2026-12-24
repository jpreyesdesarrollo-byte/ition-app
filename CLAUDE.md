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

Piel nueva (03/12/2026), la misma que el panel de ITION. El diseño anterior
(fondo blanco puro, barra blanca, botón turquesa) quedó congelado en la rama
`app-socio-diseno-anterior`.

- Fondo en tono `#F2F7F8`; las hojas (tarjetas, listas) en blanco, separadas
  con líneas finas (`#DBE6E8`, `#CFDCDF`: se tienen que ver sobre el tono). Nada de grises de relleno ni pills.
- Botón principal negro `#14191B` en pastilla (44 px, 48 en lo grande); el
  secundario blanco con borde. De la misma altura cuando van juntos, nunca dos
  apilados.
- El azul de la marca `#07566D` es la barra de abajo, flotante a 14 px de los
  bordes; lo elegido en turquesa `#077685` con borde o subrayado, nunca
  relleno. Rojo `#C2412D` para lo vencido.
- Excepción en Entrenar (04/12, Juan Pablo eligió la E2): la serie de ahora va
  en turquesa claro `#E4F0F2` con borde turquesa y el botón principal en el
  azul de la marca.
- Títulos de pantalla (`h1`) en Jost; el resto en Inter. Solo tema claro (el
  oscuro se sacó por ahora).
- Íconos de lucide-react con el mismo grosor. Espaciado en múltiplos de 4/8.
  Zonas táctiles de 44 px como mínimo. Respeto del área segura del celular.
- Las pantallas de una tarea (detalle, entrenamiento, elegir plan, resumen,
  sueltos, programa) no llevan la barra de abajo.
- Que no parezca hecho con IA: sin íconos en cuadraditos de color, sin
  etiquetas pastel, sin tarjetas dentro de tarjetas.

## Marca

`src/core/theme/marca.ts` y el bloque `:root` de `src/core/theme/estilos.css`
(`--fondo`, `--accion` = el botón negro, `--marca`, `--marca-elegido`).
Ninguna pantalla define colores propios.

## Datos

Dos modos: la demostración (`VITE_APP_MODO=demo`, la de GitHub Pages) y la base de
ITION (`VITE_APP_MODO=supabase`, el mismo proyecto de Supabase que el panel; 0051 del
panel, 23/12/2026). La app del iPhone (`npm run build:ios`, `.env.ition`) va conectada;
la clave publicable la pone la variable `SUPABASE_PUBLISHABLE_KEY` del repo en GitHub
(`build:ios:demo` arma la demostración).
- *Ingreso:* mail y código de 6 números (`signInWithOtp` / `verifyOtp`, sin contraseña). Diseño G1
  (lienzo «App · Pantalla de ingreso», 23/12): `FondoIngreso` (`core/auth/fondo-ingreso.tsx`) con la foto de
  `MARCA.fotoIngreso` desenfocada y el velo de la marca, el «iT» (`core/theme/monograma.tsx`) con «ITION»,
  el campo de vidrio y la pastilla blanca; «Tu rutina, tu QR y tu progreso.». La de sin ficha va igual.
  `vincular_mi_socio()` vincula la cuenta con su ficha por el mail; si no puede, `SinFicha`
  (`core/auth/sin-ficha.tsx`) dice por qué y qué hacer. `textos-ingreso.ts`: los errores en castellano.
- *Lectura* (`features/datos-supabase/`): todo sale de `mi_app()` (se reusa 30 s) y
  `mis_sesiones()`; `convertir.ts` traduce a los modelos de la app (los días son
  `<rutina>-d<n>`, como el catálogo; con clave, la sesión de la base lleva el id del celular).
  `perezoso.ts` carga supabase-js recién cuando una pantalla pide algo.
- *Socio:* `RepositorioSocio` (`features/socio/`): nombre, número, plan, profe, cuota y el QR
  (`mi_qr()`, uno por ventana de 30 s). Inicio, Acceso y Perfil lo usan en los dos modos.
- *Subida:* `ConSincronizacion` (`apps/cliente/con-sincronizacion.tsx`) sube con
  `sincronizarSesiones` lo terminado en el celular (al abrir, al cambiar de pantalla, al volver
  la conexión y cada 2 min) con su id como clave: reintentar no duplica. Espera 10 min a que el
  socio elija la sensación; lo de más de 14 días o lo que la base rechaza queda solo en el celular.
  Las sesiones abandonadas no suben.
- La carpeta `supabase/` de este repo es de Personal Trainers (de donde se copió): ITION no la usa.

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

Reemplazado el 04/12: ver «Inicio como el lienzo» más abajo.

## Entrenar libre y bibliotecas (03/12/2026)

Diseño y plan en `docs/superpowers/` del panel (`2026-12-03-entrenar-libre`).
- *En orden o días fijos* (`src/domain/seguimiento.ts`): `seguimientoDe`,
  `queToca` (el día que sigue, o el próximo día fijo), `cicloEnOrden`,
  `metaSemanal`. En orden no hay «sin registro» por días salteados; Inicio
  dice «Te sigue en tu rutina · día X de Y», y con días fijos y hoy sin nada,
  «El viernes te toca …» con «Hacerla hoy». Mi programa en orden muestra los
  días en secuencia (Hecho / Sigue). La demo va en orden;
  `?escenario=dias-fijos` muestra días fijos.
- *Entrenar* (barra): pestañas Rutinas (`entrenamientos.tsx`: tu rutina, elegir
  plan, las del club) y Ejercicios (`ejercicios.tsx`, búsqueda con sinónimos
  y filtros en la dirección; ficha en `/cliente/ejercicio/:id`).
- *¿Hoy otra cosa?* (`/cliente/entrenar-hoy`, sin barra): zonas → tiempo y
  equipo → «Para hoy te sirven» (primero el día de tu rutina si trabaja esa
  zona, después las del club). Desde Inicio, las 4 zonas con más rutinas y
  «Ver todo». El detalle de una del club dice «Qué trabaja», que tu rutina
  sigue, y «Hacer esta hoy». `src/features/biblioteca/`.
- Demo: `npm run catalogo` copia también `zonas`, `equipo` y
  `src/demo/ejercicios.json`. El historial de la demo sale del calendario aunque
  la rutina vaya en orden.

## Pasos con foto (04/12/2026)

Juan Pablo eligió la versión 1 del lienzo (página «Pasos con foto»): las
pantallas de un paso van a pantalla completa sobre la foto de la biblioteca,
desenfocada y con un velo del azul de la marca. Las opciones son de vidrio
claro, lo elegido queda en blanco y el botón final es una pastilla blanca.
`src/features/biblioteca/pantalla-paso.tsx` (`PantallaPaso`, `claseOpcionPaso`,
`BotonPaso`). La usan «¿Hoy otra cosa?» (la foto sigue a la primera zona
elegida) y los pasos 1 y 2 de «Elegí tu plan». El detalle del plan sigue en
`PantallaSimple`.

## Verificar antes de cada commit

`npm run verificar` (tipos, lint, pruebas y build) y `npm run test:e2e`.

## Inicio como el lienzo (04/12/2026)

Reemplazado en parte el 05/12: ver «Inicio K1» más abajo (la lógica de los casos sigue igual).

Lienzo «Inicio 1 · todos los casos» (tableros rdk-* y rde-inicio). Reemplaza
el Inicio del 02/12 (semana para tocar y tarjeta del día).
- *La foto* (`features/inicio/portada.tsx`): a todo el ancho, saludo arriba y una
  sola cosa para hoy con su pastilla blanca. Qué va lo decide `heroDeInicio`
  (`features/inicio/hero.ts`, lógica pura): en curso > ya entrenó > hizo otra
  cosa (suelto) > le toca > descanso (días fijos); aparte, sin rutina y rutina
  del profe terminada. El plan propio va siempre en orden. Los textos de cada
  caso, en `textosDeHero` (`pantallas/inicio.tsx`).
- *Debajo:* «¿Hoy otra cosa?» con fotos que se deslizan (no mientras entrena),
  tres cifras (esta semana sobre la meta, semanas seguidas, cuota; sin dato
  va «—»), la línea roja si la cuota venció, la semana sin tocar (tilde: su
  rutina; punto hueco: otra cosa; hoy en negro), la fila del caso, la sesión
  híbrida y Mi programa. Los días ya no se eligen: lo pasado está en Progreso.
- *Cuota:* en la demo, `cuotaDemo` (`src/demo/socio.ts`); `?escenario=cuota-vencida`
  la muestra vencida. En la base real sale de `mi_app().plan`.
- Las fotos de fondo van `decorativa` (sin texto alternativo).
- *Acceso y Perfil* usan la misma cuota (`cuotaDeLaDemo`): Acceso muestra el QR
  en una hoja con el socio, su plan y «Cuota al día hasta…» (o vencida, en
  rojo); Perfil suma la fila «Cuota» y «ver la cuota vencida» en la demo.

## Rutina, Entrenar y Progreso como el lienzo (04/12/2026)

Diseño y plan en `docs/superpowers/` (`2026-12-04-rutina-entreno-progreso`).
Lienzo: página «Rutina, entreno y progreso».
- *Detalle de la rutina (A):* `EncabezadoRutina` es la foto a todo el ancho con
  «Día X de Y» (o «Del club») y el nombre en Jost; la hoja blanca sube encima con
  las pestañas por día (`nav` «Días de la rutina», links al mismo detalle de otro
  día; no en sueltos ni planes de un día) y la lista.
- *Entrenar (E2):* `DemostracionEjercicio` con `portada` (foto a todo el ancho,
  velo de la marca, barra con volver, avance, pausa y opciones). Las series:
  `SerieAbierta` (la de ahora, o la que se tocó: kilos de a 2,5 y repeticiones
  grandes, «La vez pasada» con `vezPasada`) y `SerieCerrada` (una línea; tocarla
  la abre). Abajo, «Ejercicios» y «Hice la serie N» en el azul de la marca;
  sin pendientes, «Siguiente ejercicio» / «Finalizar». «Pasar al siguiente
  ejercicio» deja series sin hacer.
- *Progreso (P3):* con historial, `PortadaProgreso` (foto con velo, el mes con
  «Tu mejor mes hasta ahora» solo si es cierto, tres cifras de vidrio, esta
  semana, por semana con la meta y los últimos, que abren su resumen). Debajo,
  «Más detalle» con el período y Fuerza, Constancia y Rendimiento de siempre.
  Sin historial, el estado inicial de antes.
- Cálculos en `src/domain/resumen-progreso.ts`: `vezPasada`, `resumenDelMes`,
  `semanaDeLaRutina`, `porSemana`.


## Panel con el diseño anterior (04/12/2026)

Juan Pablo quiere mostrar las dos versiones del panel a la vez para que su
socio elija. El panel nuevo es `app-ition.automatia-uy.workers.dev`; el
anterior (rama `panel-diseno-anterior` del panel, congelada el 02/12) se
publica con esta demo en `…github.io/ition-app/panel-anterior/`.
- `public/panel-anterior/` es el build de esa rama (solo datos de
  demostración), hecho con `vite build --base /ition-app/panel-anterior/` y
  `BrowserRouter` con `basename` = `BASE_URL` (cambio local, sin commit en la rama).
- `public/404.html` es una copia de su `index.html`: GitHub Pages lo sirve en
  las direcciones del panel (`/panel-anterior/socios`…) y el panel las resuelve.
  La app usa rutas con `#`, así que no le afecta.
- Para rehacerlo: worktree de la rama, `npm ci`, el cambio del `basename`,
  el build y copiar `dist` a `public/panel-anterior/` (sin `_headers`).

## Entrenar, Más detalle y la ficha como el lienzo (04/12/2026)

Lienzo: página «Entrenar, más detalle y ejercicio». Juan Pablo eligió R3, M3 y F1. Diseño y
plan en `docs/superpowers/` (`2026-12-04-entrenar-detalle-ejercicio`).
- *Pieza común:* `TarjetaFoto` (`features/imagenes/tarjeta-foto.tsx`): foto del ejercicio (o la
  de la categoría), velo de la marca, texto blanco abajo y `arriba` opcional.
- *Entrenar › Rutinas (R3):* los días de tu rutina en fotos que se deslizan (primero el que
  sigue, o con días fijos el que toca, con «Empezar»; los hechos, apagados); zonas en círculos
  con foto (`claveFotoDeZona`) que filtran como antes; «Cortas, para hoy» (`cortasDelClub`: hasta
  6 de 30 min o menos), que se esconde al buscar o elegir zona; «Del club» con miniaturas.
  Historial pasó a un link arriba de la tira.
- *Progreso › Más detalle (M3):* en Fuerza, una tarjeta con foto por ejercicio (cifra actual y
  «Subió/Bajó/Igual»; con un registro, nada) que elige el gráfico (en el azul de la marca); y
  «Récords del período» (`recordsDelPeriodo`: superar la mejor marca de antes del período; sin
  historia previa no hay récord). Se fueron el selector de ejercicio, los indicadores y «Tus
  principales avances». Pestañas en turquesa para las tres vistas.
- *Ficha del ejercicio (F1):* la foto o el video a todo el ancho con el nombre encima (el volver
  va sobre la foto), datos en fila, «Cómo se hace» con números grandes, «A tener en cuenta»,
  «Está en tu rutina» (`enTuRutina`, por nombre en la rutina vigente; si no está, no aparece) y
  «Otros de …» en fotos.
- *Texto en una línea:* el título de una tarjeta con foto puede ir en dos renglones
  (`data-varias-lineas` + `line-clamp-2`); el resto de la regla sigue igual.

## Pantalla de carga (04/12/2026)

Lienzo «Pantalla de carga»: Juan Pablo eligió la B con «ITION» arriba del pulso. Vive en
`index.html` (HTML, CSS y un script chico, así aparece antes que React): la marca entra
desenfocada, se dibuja la línea de pulso, «Preparando tu día», y la app se abre en un círculo
desde el centro (el telón se agujerea con `mask-image` y `--r`). Espera a que `#root` tenga algo
y a las tipografías, con 2,5 s de mínimo y 5 s de máximo (red de seguridad a los 6,5 s). Una vez
por sesión (`sessionStorage` `ition-carga`); no aparece con «reducir movimiento» ni en las
pruebas automáticas (`navigator.webdriver`).

## Historial y resumen como el lienzo (04/12/2026)

Lienzo «Historial y resumen»: Juan Pablo eligió H1 y S2. Diseño en
`docs/superpowers/specs/2026-12-04-historial-resumen-design.md`.
- *Historial (H1):* la foto del último entrenamiento con el período, «Historial» y tres cifras de
  vidrio (`CifraVidrio`: entrenamientos, tiempo, por semana con `promedioSemanal`); hoja blanca
  con los filtros en pastillas y la lista por mes (mes sin año si es el actual, con cuántos y
  cuánto tiempo). Las filas ya no dicen «Completado».
- *Resumen (S2):* `BloqueResumen` en el azul de la marca (tilde, completado o guardado, la rutina
  como h1, duración, series y volumen) con «Mejor que la vez pasada» (`contraLaVezPasada`: cada
  ejercicio contra la última sesión anterior que lo tiene; si además es récord, abre Progreso).
  Debajo, la sensación del 1 al 5 y los ejercicios con «Vez pasada: +2,5 kg / igual / −2,5 kg».

## Inicio K1 (05/12/2026)

El socio de Juan Pablo pidió no mostrar una foto de cuerpo tan grande arriba; Juan Pablo eligió
K1 («un poco de toda la app»). Sin foto grande ni bloque azul:
- *Arriba:* `Saludo` (fecha, «Hola, …» en Jost, perfil) y `TarjetaHoy` (`features/inicio/portada.tsx`):
  hoja blanca con foto chica de 64 px, la línea en turquesa, el título y el botón negro, con el
  secundario al lado («Empezar» + «Ver rutina» cuando le toca). Los casos siguen en
  `heroDeInicio` / `textosDeHero`.
- *Mosaico* (`features/inicio/mosaico.tsx`): Acceso (QR), Esta semana (cifra, barra por la meta,
  semanas seguidas), Progreso (por semana, la actual en turquesa, y el récord de los últimos 90
  días o los entrenamientos del mes), Cuota (fecha, al día o vencida, y el plan) y Último
  (foto de su día, rutina, día y tiempo; lleva al resumen). Cada pieza es un link a su parte.
- *Debajo:* la fila del caso, la sesión híbrida, «¿Hoy otra cosa?» en círculos
  (`HoyOtraCosa circulos`, 5 zonas) y Mi programa (el único lugar desde donde se abren todos los
  programas). La semana de lunes a domingo y las tres cifras en fila se fueron.
- Los textos de dos renglones de las piezas van con `data-varias-lineas` + `line-clamp-2`.

## El ejercicio a pantalla completa (D3, 05/12/2026)

Reemplaza a la hoja que subía sobre la rutina (se veía la foto de atrás y el video con la barra del
iPhone). Lienzo «App · Ejercicios para pasar»: Juan Pablo eligió la D3 porque los videos son
horizontales. `FichaEjercicio` (`features/ejercicios/ficha-ejercicio.tsx`) recibe los ejercicios del
día y el índice tocado: el video arriba entero (16:9, en bucle, sin sonido, sin `controls`; se toca o
«Demostración» para pausar; sin video, la foto), el nombre con las flechas, la tira «Ejercicios del
día» (el de ahora con borde turquesa, los hechos con tilde vía `hechos`), los datos en fila, «Cómo se
hace», «Ver la ficha completa» (desde el detalle) y abajo el anterior y el siguiente con su nombre
(«Listo» en el último). Se pasa de uno a otro con las flechas, la tira, deslizando el video o con ← →.
Desde el detalle y durante el entrenamiento (abre en el ejercicio de ahora; mirar otro no lo cambia).

## Se abre en Inicio (05/12/2026)

El ícono del celular guarda la dirección que estaba abierta al agregarlo (con las rutas en el «#»,
también la pestaña), así que la app se abría siempre en Progreso. `corregirEntrada()`
(`src/lib/entrada.ts`, en `main.tsx`): la primera vez de cada sesión, si la dirección es una pestaña
de la barra (Progreso, Entrenar, Acceso, Perfil) pasa a Inicio; las pantallas de una tarea quedan como
están y recargar no cambia nada. Solo con rutas en el «#» y no en las pruebas automáticas.

## Inicio L1 y detalle A2 compacta (06/12/2026)

Lienzo «App · Inicio sin Acceso» (Juan Pablo eligió L1) y «App · Detalle de la rutina sin foto grande»
(A2, más compacta arriba).
- *Inicio L1:* se fue la pieza de Acceso (el QR sigue en la barra) y los círculos de «¿Hoy otra cosa?».
  Debajo de lo de hoy, `TiempoHoy` (`features/inicio/tiempo-hoy.tsx`): «¿Cuánto tiempo tenés hoy?» con
  20 / 30 / 45 min / 1 h (`TIEMPOS`) y «o elegí la zona»; no aparece mientras entrena. «Esta semana»
  ocupa el ancho con los días de lunes a domingo (`SemanaDias` en `mosaico.tsx`: tilde lleno con su
  rutina, aro con otra cosa, hoy con borde negro) y las semanas seguidas abajo.
- *Empezar por el tiempo:* `rutaEntrenarHoy({ minutos })` → `?min=30`: el paso 1 dice «Paso 1 de 3 · 30
  min», lo lleva al elegir zona y el paso 2 lo trae elegido (`PasoZonas` / `PasoTiempo` con `minutos`).
- *Detalle A2 compacta:* `EncabezadoRutina` ya no es la foto a todo el ancho: volver con la línea de
  contexto (tipo y cuándo) y el estado a la derecha, y una tarjeta de resumen con foto de 56 px,
  «Día X de Y», el nombre (h1) y «min · ejercicios · series». Los días van en tarjetas («Día N» +
  nombre; la elegida con borde turquesa), «Ejercicios» (h2) y la lista en una hoja blanca con
  miniaturas cuadradas. Todo sobre el tono; el botón de abajo, sobre el tono.

## Inicio F2 (16/12/2026)

Lienzo «App · Inicio E1, arriba y abajo de nuevo»: Juan Pablo eligió la F2. Reemplaza al L1.
- *Arriba* (`features/inicio/encabezado.tsx`): «Hola, …» chico, el mes como título (h1) y la cuota en una
  pastilla con un aro que se llena con los días que quedan (`estadoCuota` en `cuota.ts`: «Al día · 16 días»,
  «Vence hoy», «Cuota vencida» en rojo). Lleva al Perfil.
- *La semana* (`semana-pastillas.tsx`): lunes a domingo en pastillas blancas como en nutrición; hoy en el
  azul de la marca, punto turquesa si entrenó su rutina, aro si hizo otra cosa.
- *Lo de hoy* (`PortadaHoy` en `portada.tsx`): la foto con velo, el antetítulo en una pastilla de vidrio, el
  título y dos botones de la misma altura (blanco y vidrio). Los casos siguen en `heroDeInicio` / `textosDeHero`.
- *Debajo:* la fila del caso, la nota, el aviso de cuota vencida, «¿Hoy otra cosa?» en fotos (`HoyOtraCosa`,
  no mientras entrena), «Tu progreso» (`progreso-inicio.tsx`: esta semana sobre la meta, semanas seguidas
  con el récord de 90 días, y el último entrenamiento en una foto) y Mi programa. Se fueron el mosaico y
  «¿Cuánto tiempo tenés hoy?».

## App de iPhone con Capacitor (16/12/2026)

La misma app, envuelta con Capacitor 9 (`capacitor.config.ts`, proyecto en `ios/` con Swift Package
Manager, sin CocoaPods). Se publica como actualización de «Ition Gym», que ITION ya tiene en App Store
Connect (cuenta de ITION GYM SAS, equipo `8H7N7Z6G8V`): versión **12.0** (la publicada es la 11.1.5).
Bundle ID `com.app.itiongym` (el de «Ition Gym», ID de Apple 6758112741) en `capacitor.config.ts` y en
`ios/App/App.xcodeproj/project.pbxproj`: tiene que ser ese para salir como actualización.
- *Construir:* `npm run build:ios` (demo, rutas con `#`, `dist-ios` sin el panel anterior) y
  `npx cap sync ios` (la CLI de Capacitor 9 pide Node 24: acá `npx -y node@24 node_modules/@capacitor/cli/bin/capacitor sync ios`).
- *Lo del teléfono* (`src/lib/nativo.ts`, ganchos en `use-nativo.ts`; en la web no hacen nada):
  vibración al hacer una serie, al terminar y al fin del descanso; pantalla prendida mientras entrena;
  aviso del descanso con el celular bloqueado (se programa solo si la app queda de fondo); brillo al
  máximo en Acceso; «Compartir» en el resumen (`features/sesiones/resumen/compartir.ts`); la hora y la
  batería en blanco sobre fotos y el azul (`useBarraDeEstado('clara')`) y durante el telón de carga
  (`telonDeCarga`, evento `ition-carga-fin` de `index.html`).
- *Ícono y pantalla de inicio:* `node scripts/ios/generar-imagenes.mjs` (elegido el 18/12: el «iT» blanco sobre
  casi negro, con el punto y la línea en turquesa; lienzo «App · Ícono nuevo»). El mismo script hace el
  de la web: `public/favicon.svg` y `public/icono-180/192/512.png` (`apple-touch-icon` en `index.html`).
- *GitHub* (`.github/workflows/ios.yml`, Mac `macos-26`): en cada cambio la compila para el simulador sin
  firmar; a mano («Run workflow», «Subir a TestFlight») la firma con la clave de la API de App Store
  Connect y la sube a TestFlight. Secretos que carga Juan Pablo: `APP_STORE_KEY_ID`,
  `APP_STORE_ISSUER_ID`, `APP_STORE_KEY_P8`. Subir a TestFlight no la publica para los socios.
  Se archiva sin firmar y la firma de distribución la pone la exportación (la cuenta de ITION no tiene
  iPhones registrados: firmar al archivar pide un perfil de desarrollo). Si las Mac Apple Silicon de
  GitHub están sin lugar, «Run workflow» con la Mac `macos-26-intel`. Primera subida: 23/12/2026,
  versión 12.0, compilación 14. Apple avisa que desde abril de 2027 hay que compilar con Xcode 27.

## Detalle, ficha, Entrenar e Inicio del 23/12 (lienzos V3, PL2 compacta, S4 y S6)

- *Detalle de la rutina (V3):* todo sobre la foto desenfocada con el velo de la marca (`FondoFoto`,
  `features/imagenes/fondo-foto.tsx`, y `VIDRIO`): volver y «Día X de Y» en vidrio, el nombre en Jost
  grande, tres cifras de vidrio, los días como pastillas (la elegida en blanco), la lista de ejercicios en
  filas de vidrio (`ListaEjercicios vidrio`) y la pastilla blanca abajo. La hora va en blanco.
- *Ficha del ejercicio (V3):* sobre la foto del ejercicio; arriba ‹ «rutina / Ejercicio N de M» › y la
  cruz; el video en una tarjeta con «Demostración» y el botón de pantalla completa (`requestFullscreen`, o
  `webkitEnterFullscreen` en el iPhone); datos en cuadros de vidrio (Reps; el descanso con segundos va
  «90 s»), «Cómo se hace» y la tira abajo.
- *Entrenar sin rutina (PL2 compacta):* `CuantosDias` en `entrenamientos.tsx`: «¿Cuántos días podés
  venir?» en el azul y 2 a 5 días en pastillas que abren `rutaElegirPlan(d)`.
- *Inicio con rutina (S6):* el profe en la pastilla de lo de hoy («Rutina de Diego · día 2 de 3», sale de
  `mi_app().socio.entrenador`); debajo, `FranjaAzul` «¿Hoy otra cosa?» (abre Entrenar hoy); «Tu progreso»
  con las dos cifras en una sola hoja y el último entrenamiento en su foto. Se fueron las fotos de zonas.
- *Inicio sin rutina (S4):* «Armemos tu semana», `FranjaAzul` «Elegí tu entrenamiento de hoy», `HojaProfe`
  y `MientrasTanto` (entrenar algo hoy y las cortas del club), en `features/inicio/sin-rutina.tsx`.

## Tacto de iPhone (23/12/2026)

Diseño y plan en `docs/superpowers/` (`2026-12-23-tacto-iphone`). Para que, abierta desde el ícono,
no se note que adentro hay una página web. **Es la base de las próximas apps de AutomatIA:** todo vive
en `src/core/tacto/` (más un Swift), sin nada de ITION, y se copia tal cual a una app nueva.
- *Vibraciones* (`vibrar.ts`): `tocar('seleccion' | 'confirmacion' | 'error')`. `instalarTacto()` (en
  `main.tsx`) escucha los toques: lo que tiene `data-tacto="seleccion"` vibra solo (la barra, las opciones
  de los pasos, los días, las flechas de la ficha). Confirmación y error se llaman a mano (código al entrar,
  elegir el plan). En la web no hacen nada.
- *Transiciones* (`entrada.ts`, `pantalla-animada.tsx`): `PantallaAnimada` hace entrar la pantalla según
  la navegación: una de una tarea desde la derecha, entre pestañas un fundido, volver un fundido corto,
  reemplazar (cambiar de día) nada; «reducir movimiento», nada. Se mueve con `left`, no con transform, para
  no romper los `position: fixed`. La usan `LayoutCliente` (pestañas, `pestanas.ts`) y `ConSincronizacion`
  (pantallas de una tarea), así la barra no se vuelve a montar.
- *Volver deslizando* (solo iPhone): `ios/App/App/VistaTacto.swift` (subclase de `CAPBridgeViewController`,
  usada en `CapacitorView.swift`) prende el gesto nativo y registra el complemento `GestoVolver`.
  `useSinGestoVolver()` (`gesto-volver.ts`) lo apaga en el entrenamiento y en el ingreso.
- *Botones y señales de web* (`estilos.css`, capa base): todo lo que se toca se achica a 0,97 con `scale`
  (no lo deshabilitado ni `data-sin-toque`); sin selección de texto (salvo campos), sin menú de mantener
  apretado y sin arrastrar imágenes.
- *Esqueletos* (`esqueletos.tsx`): la forma de Inicio, Entrenar, Progreso y el detalle, adentro de `EstadoCarga`.
- *Tirar para actualizar* (`tirar-para-actualizar.tsx`): en Inicio, solo desde arriba; vibra al pasar el
  umbral y actualiza las consultas.
- *App nueva:* copiar `src/core/tacto/`, el bloque «Tacto de iPhone» de `estilos.css` (keyframes
  `entrar-*` y la capa base), `VistaTacto.swift` (y usarla en `CapacitorView.swift` y en el proyecto de
  Xcode), llamar `instalarTacto()` en `main.tsx` y envolver el layout con `PantallaAnimada`.

## Entrenar sobre la foto (E1, 24/12/2026)

Lienzo «App · Entrenar, la serie de ahora»: Juan Pablo eligió la E1 (vidrio sobre la foto, como el detalle y la
ficha V3). Reemplaza la portada a todo el ancho del 04/12.
- *Fondo:* la foto del ejercicio desenfocada con el velo (`FondoFoto`); arriba, la `Barra` con botones de vidrio,
  «rutina · ejercicio N de M», el nombre y el objetivo con «Técnica».
- *Video:* `TarjetaVideo` (`features/sesiones/entrenamiento/tarjeta-video.tsx`): 16:9 con bordes redondeados, en
  bucle y sin sonido; «Demostración» lo pausa y tocarlo lo abre a pantalla completa (`lib/pantalla-completa.ts`,
  que comparte con la ficha).
- *Series:* `SerieAbierta`/`SerieCerrada` con `vidrio`: la de ahora en una hoja blanca que late (`animate-latido`,
  `data-latido`) con un punto que parpadea (`animate-punto`); las demás en filas de vidrio. «Reducir movimiento» las
  deja quietas.
- *Abajo:* la lista en vidrio y «Hice la serie N» en una pastilla blanca, sobre un degradé oscuro.
- *Títulos bajo la hora:* Acceso y Progreso (sin historial) también dejan el espacio del área segura arriba.
