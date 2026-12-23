# Tacto de iPhone (23/12/2026)

## Para qué

Juan Pablo probó la app desde TestFlight y no nota diferencia con usarla en la web. El objetivo es que,
abierta desde el ícono del iPhone, se sienta como una app nativa: que se mueva, responda y vibre como
las apps que el socio ya usa.

Esta app es la de ITION, pero también es la base de las próximas apps de AutomatIA: cuando se haga una
nueva, tiene que salir con este mismo tacto desde el primer día. Por eso todo se arma como piezas
genéricas, sin nada de ITION adentro.

## Enfoques

- **A. Una capa de tacto sobre la app que ya existe** (elegida por Juan Pablo): gesto de volver,
  transiciones, vibraciones, botones parejos y sacar lo que delata la web. Uno o dos días, sin tocar
  el diseño.
- B. Lo de A más barra y navegación nativas: más nativo, pero con complementos poco maduros, rompe la
  barra elegida y suma riesgo en la revisión de Apple.
- C. Rehacer en nativo: semanas, para una diferencia que con A casi no se nota.

## Qué entra

1. **Volver deslizando desde el borde izquierdo** (solo en el iPhone). El gesto nativo de la vista web
   (`allowsBackForwardNavigationGestures`), con una subclase de `CAPBridgeViewController`. Se apaga
   durante el entrenamiento y en el ingreso, para no salir sin querer.
2. **Transiciones entre pantallas.** Una pantalla de una tarea (detalle, ficha, entrenar hoy, elegir plan,
   historial, resumen) entra desde la derecha; el botón de volver la saca hacia la derecha. Entre pestañas
   de la barra, un fundido corto. La barra de abajo queda quieta. Con el gesto de volver no se suma otra
   animación (el iPhone ya anima).
3. **Vibraciones con un mismo criterio en toda la app:**
   - *Selección* (muy leve): cambiar de pestaña, elegir días, zona, tiempo, plan, filtro, pasar de
     ejercicio.
   - *Confirmación*: código correcto al entrar, plan elegido, serie hecha, entrenamiento terminado.
   - *Error*: código equivocado, algo que no se pudo guardar.
   - En la web no hacen nada.
4. **Botones parejos:** todo lo que se toca responde igual (se achica apenas al apretar), con una sola
   regla en el CSS que usan el botón, las tarjetas y las filas.
5. **Sacar lo que delata la web:** sin selección de texto ni menú de mantener apretado (salvo en campos),
   imágenes que no se arrastran, sin zoom por doble toque.
6. **Mientras carga, la forma de la pantalla que viene** (Inicio, Entrenar, Progreso y el detalle de la
   rutina), en vez de los bloques grises genéricos.
7. **Tirar hacia abajo en Inicio para actualizar**, con una vibración leve cuando llega al punto.

## Reutilizable en las próximas apps

- Todo vive en `src/core/tacto/` (vibraciones, transiciones, botón parejo, tirar para actualizar,
  esqueletos base) y en un archivo Swift propio del proyecto de iPhone (el gesto de volver). Nada lee
  la marca ni datos de ITION: los colores salen de las variables de la marca, como el resto.
- Las pantallas solo lo usan (por ejemplo, `tocar('seleccion')` o la clase del botón); no copian la
  lógica.
- Una sección en `CLAUDE.md` dice qué copiar a una app nueva y cómo se usa. En el próximo cierre de la
  skill de apps de AutomatIA se propone sumarlo al catálogo de piezas.

## Qué no entra

- No cambia ningún diseño elegido (colores, pantallas, barra).
- Nada de componentes nativos de terceros.
- «Reducir movimiento» del iPhone apaga las transiciones, como ya pasa con la pantalla de carga.

## Cómo se comprueba

- Pruebas de la app para el criterio de vibraciones y para que las transiciones respeten «reducir
  movimiento»; las pruebas en el navegador siguen pasando.
- El gesto y las vibraciones solo se sienten en un iPhone: se prueban en TestFlight.

## Queda a criterio de quien lo construya

- Las duraciones y curvas exactas (cortas: 250–350 ms, la curva de la marca).
- Cómo se apaga el gesto durante el entrenamiento (un complemento chico propio de la app).
