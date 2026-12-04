# Entrenar › Rutinas, Progreso › Más detalle y la ficha del ejercicio — diseño

Fecha: 04/12/2026 · Lienzo: página «Entrenar, más detalle y ejercicio» (tableros `cinco-*`).
Elegidas por Juan Pablo: **R3**, **M3** y **F1**.

## Por qué

Las tres pantallas quedaron con el estilo viejo (listas grises, chips, títulos chicos) al lado
de Inicio, la rutina, Entrenar y la portada de Progreso, que ya tienen la piel con fotos y el
velo de la marca. Hay que darles la misma vida sin cambiar qué hacen.

## Objetivos

- **Entrenar › Rutinas (R3).**
  - Los días de la rutina pasan a ser fotos que se deslizan. El que sigue va primero, más
    grande, con borde turquesa y «Empezar». Los hechos van más apagados con «✓ Hecho».
  - Las zonas pasan de chips a círculos con foto, su nombre y cuántas rutinas tienen.
  - Se suma «Cortas, para hoy»: las rutinas del club de menos minutos, en fotos.
- **Progreso › Más detalle (M3), pestaña Fuerza.**
  - Una tarjeta con foto por ejercicio, que se deslizan. Cada una muestra la cifra actual y
    si subió, bajó o quedó igual. La elegida lleva borde turquesa.
  - Debajo, el gráfico del ejercicio elegido en una hoja blanca, con el cambio en %.
  - Al final, los «Récords del período».
- **Ficha del ejercicio (F1).**
  - La foto o el video a todo el ancho, con el velo y el nombre encima.
  - Los datos en una fila: zona, también, equipo y nivel.
  - «Cómo se hace» con el número grande en turquesa.
  - La fila «Está en tu rutina», solo si está.
  - «Otros de …» en fotos que se deslizan.

## No objetivos

- No cambian los datos, los cálculos de constancia ni de rendimiento, ni las rutas.
- No se suman funciones nuevas a la app del socio. Lo único nuevo es mostrar datos que ya
  existen: los récords y «Está en tu rutina».
- No se toca el panel.

## Lo que no puede pasar

- Que deje de poder buscarse una rutina o filtrarse por zona.
- Que desaparezca la lista completa del club.
- Que un dato inventado se vea como real. Si falta un dato, no se muestra o va «—».
- Íconos en cuadraditos de color, etiquetas pastel o tarjetas dentro de tarjetas.

## Decisiones (mías, a confirmar al leer)

1. **R3 sigue con buscador y lista completa.**
   - El buscador queda arriba, como hoy.
   - Tocar un círculo de zona filtra igual que el chip de hoy: lo elegido con borde turquesa,
     y tocarlo otra vez lo saca.
   - Debajo de «Cortas, para hoy» sigue «Del club» con todas, ahora con miniatura.
   - Al buscar o elegir una zona, «Cortas» se esconde y queda la lista filtrada.
2. **«Cortas, para hoy»:** las rutinas del club de 30 minutos o menos, de la más corta a la
   más larga, hasta 6.
3. **Fotos de los días y de las zonas.**
   - Cada día usa la foto de su primer ejercicio que tenga foto y, si ninguno tiene, la de
     su categoría, como el detalle de la rutina.
   - Cada zona usa la foto de un ejercicio de esa zona de la biblioteca. Así piernas y
     glúteos no repiten foto.
4. **Días fijos:** la tira se arma igual. En lugar de «Te sigue» va «Te toca el jueves», con
   el próximo día fijo y la misma lógica de hoy.
5. **Sin rutina:** se mantiene «Elegí tu plan». El acceso a «Historial» pasa a un link
   arriba de la tira, como en el tablero.
6. **M3 · tarjetas.** Una por ejercicio con datos en el período, en el mismo orden que hoy
   tiene el selector. Arranca en el predeterminado de hoy y tocar una la elige, igual que el
   selector. El selector se va porque la tira lo reemplaza.
7. **M3 · récords.** Son los ejercicios cuya mejor marca del período supera la mejor
   anterior al período, con la fecha en que se logró. Sin registros anteriores no cuenta
   como récord. Sin récords, la sección no aparece.
   - «Tus principales avances» se va, porque las tarjetas ya muestran el cambio.
   - La fila de tres indicadores (cambio, entrenamientos y constancia) también se va: el
     cambio queda en la tarjeta y lo demás ya está en la portada.
8. **Constancia y Rendimiento:** mismo contenido. Cambian las pestañas (subrayadas en
   turquesa) y el selector de período (pastilla blanca), para que las tres se vean iguales.
9. **F1 · «Está en tu rutina».** Se busca el ejercicio por nombre en la rutina vigente del
   socio y muestra el día, las series y el descanso. Si está en varios días, va el primero.
   Si no está, no aparece.
10. **F1 · el video.** Si el ejercicio tiene video, se reproduce en el mismo lugar, como en
    Entrenar. «A tener en cuenta» sigue, debajo de «Cómo se hace», cuando hay.

## Lo que queda al que construye

Espaciados finos, el componente de tarjeta con foto (reusar `FotoDeEntrenamiento` y el velo
de `EncabezadoRutina`) y los textos de accesibilidad.
