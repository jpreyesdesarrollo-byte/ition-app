# Rutina, Entrenar y Progreso como el lienzo · diseño

Fecha: 04/12/2026. Lienzo: página «Rutina, entreno y progreso»
(https://claude.ai/artifact/PaDii4hXkL45nqtsMb9d2S).

## Para qué

Las tres pantallas que el socio usa en el gimnasio, con el celular en la mano,
quedaron con el diseño de antes mientras Inicio, Acceso y los pasos pasaron a
la piel nueva con foto. Juan Pablo eligió una versión de cada una después de
cuatro rondas de dibujos. El objetivo es que la app se vea entera de una misma
mano, sin perder nada de lo que hoy funciona.

## Lo que eligió Juan Pablo

- **Detalle de la rutina → A** (tablero `tres-rutina-a`): foto grande del
  primer ejercicio arriba, con el antetítulo («Te sigue en tu rutina · día 1
  de 3»), el nombre del día en Jost grande y «Fuerza · 45 min · 6 ejercicios».
  Encima de la foto, volver y el menú. Debajo, una hoja blanca con esquinas de
  28 px que sube sobre la foto: pestañas por día de la rutina (subrayado
  turquesa en el elegido) y la lista de ejercicios con foto chica, nombre,
  «4 × 8–12 · 90 s» y flecha. Abajo, el botón negro «Empezar entrenamiento»
  con un degradé para que no tape la última fila.
- **Entrenar → E2** (tablero `tres-entreno-e2`): foto del ejercicio arriba
  con un velo del azul de la marca, «Ejercicio 1 de 6», el nombre en Jost y
  «4 × 8–12 · 90 s de descanso · Técnica». Encima, cerrar, la barra de avance
  por ejercicio y ver el video. Debajo, la hoja blanca con las series:
  - las hechas en una línea («Serie 1 · 42,5 kg × 10») con fondo tono y tilde;
  - **la de ahora abierta**, en turquesa claro con borde turquesa: «Serie 2 ·
    ahora», «La vez pasada: 40 × 9» y dos controles grandes de kilos y
    repeticiones con − y +;
  - las que faltan en una línea con el círculo vacío.
  Abajo, una franja turquesa clara «Después, 90 s de descanso» y el botón en
  el **azul de la marca** «Hice la serie 2».
- **Progreso → P3** (tablero `tres-progreso-p3`): arriba, foto con el velo de
  la marca, «Progreso», el mes, un título y tres cifras de vidrio
  (entrenamientos, minutos y semanas seguidas). Debajo, una hoja blanca con
  «Esta semana» (L a D, tilde en los días que entrenó su rutina, hoy con
  borde, «3 de 3 · meta cumplida»), las barras «Por semana» con la línea de la
  meta y «Últimos» con foto, nombre, cuándo, esfuerzo y minutos.

## Cómo se hace (decisiones mías, para revisar)

1. **Nada de lógica nueva en la base:** todo sale de lo que la app ya tiene
   (asignaciones, historial, sesión activa) con funciones puras y probadas.
2. **«La vez pasada»** en Entrenar: la última sesión completada que tenga el
   mismo ejercicio; se muestra lo que hizo en esa serie. Si no hay, la línea
   no aparece (nunca se inventa).
3. **Progreso no pierde lo que tiene:** P3 pasa a ser lo primero que se ve.
   Fuerza, Constancia y Rendimiento (con su período) quedan debajo de
   «Últimos», en «Más detalle», con los mismos enlaces de hoy.
4. **El título de Progreso** dice «Tu mejor mes hasta ahora» solo si este mes
   tiene más entrenamientos que cualquier mes anterior; si no, «12
   entrenamientos en noviembre». Sin historial, el estado inicial de hoy.
5. **Pestañas por día** en el detalle: llevan al mismo detalle del otro día de
   la rutina, con la misma fecha (como «Hacerla hoy»). Los sueltos y los
   planes de un solo día no las muestran.
6. **Se mantiene lo que ya anda:** el video y la ficha de técnica, el
   descanso con su tarjeta, corregir una serie hecha, abandonar, la lista de
   ejercicios de la sesión, los estados de carga, error y sin conexión.

## Choca con las reglas de diseño

La regla dice «lo elegido en turquesa con borde o subrayado, nunca relleno» y
«botón principal negro». E2 rellena la serie de ahora de turquesa claro y usa
el botón en el azul de la marca. Propuesta: sumar a las reglas que **en
Entrenar** la serie de ahora va en turquesa claro con borde y el botón
principal en el azul de la marca. El resto de la app sigue igual.

## Fuera de esto

Conectar a la base real, el registro de mediciones del cuerpo y las pestañas
«Este año» y «Récords» del lienzo A (P3 no las tiene).

## Cómo se prueba

Pruebas de las funciones nuevas («la vez pasada», el título del mes, la
semana y las barras), las pruebas de pantalla de las tres y el recorrido en
el navegador que ya existe, actualizado. `npm run verificar` y
`npx playwright test` en verde antes de publicar.
