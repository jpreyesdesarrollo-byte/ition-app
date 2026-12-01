# App del socio de ITION y panel en celular · diseño corto

Aprobado por Juan Pablo el 01/12/2026, para la reunión con ITION del 02/12.

## Para qué

ITION quiere que el socio vea en el celular la rutina que el entrenador le arma
en el panel web y entre al gimnasio con su QR. Después la van a publicar ellos
en las tiendas, con su cuenta. Juan Pablo quiere revender el sistema (panel y
app) a otros gimnasios: ITION es el primero.

## Decisiones tomadas

- **Origen de la app:** se copian las pantallas de la app del alumno de
  Personal Trainers (`jpreyesdesarrollo-byte/personal-trainers`). Personal
  Trainers sigue su camino aparte. Juntar las dos copias queda para más adelante.
- **Diseño:** la dirección que Juan Pablo ya aprobó en Personal Trainers (su
  imagen de referencia: fondo blanco, foto protagonista, sans serif, detalles
  negros), terminada para que se vea profesional y no hecha con IA:
  - sin fondos ni recuadros grises, sin pills, sin bloques de color relleno;
  - separaciones con líneas finas;
  - botones discretos, de la misma altura cuando van juntos, nunca dos apilados;
  - el color del gimnasio solo en la acción principal; rojo para lo vencido;
  - una sola familia de íconos con el mismo grosor; espaciado en múltiplos de 8;
    zonas táctiles de 44 px como mínimo; respeto del área segura del celular.
- **Marca configurable:** nombre, logo y color salen de un solo lugar
  (`core/theme/marca.ts` y el bloque `:root` de `estilos.css`). ITION: turquesa
  `#087F91`.
- **Primera versión:** Inicio, Rutina (detalle), Entrenamiento, Progreso, Acceso
  con QR y Perfil. Lo demás de Personal Trainers (panel del entrenador, híbrido)
  no se muestra en esta app.
- **Datos:** de demostración y marcados como tales. Conectar a la base de ITION
  (`mi_app()`, `mi_qr()`, `registrar_mi_sesion`) es el paso siguiente, después
  de la reunión.
- **Publicación:** para mostrar mañana desde el celular. Si el repo no publica
  solo en Cloudflare, se publica como página privada de Claude.

## Panel en celular

El panel (`app-ition`) mantiene su diseño tal cual (decisión del 26/11,
confirmada el 01/12). Solo se acomodan Hoy, Socios, Cobros y Recepción para la
pantalla chica, con el mismo estilo: menos apilado de la compu, más compacto.

## Guion de la reunión

Una página: qué mostrar y en qué orden, y las pocas preguntas que solo ITION
puede contestar (con qué cuenta está publicada su app actual, qué módulos del
panel prender, textos de los mensajes automáticos).

## Fuera de alcance esta noche

Conexión a la base real, publicación en tiendas, notificaciones, el panel del
entrenador dentro de la app, unificar con Personal Trainers.
