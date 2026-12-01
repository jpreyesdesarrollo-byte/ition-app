import type { TipoMovimiento, UnidadPrincipal } from '@/domain/hibrido/modelos'

/**
 * Ejercicios generales con video de demostración (Higgsfield, 26/11) que
 * todavía no están en ninguna rutina. Se suman a la biblioteca del
 * entrenador para armar sesiones. `clave` es la de `FOTOS_DE_EJERCICIO`.
 */
export interface EjercicioConVideo {
  clave: string
  nombre: string
  descripcion: string
  tipo: TipoMovimiento
  unidad: UnidadPrincipal
  equipamiento: string[]
  conCarga: boolean
}

function e(
  clave: string,
  nombre: string,
  descripcion: string,
  equipamiento: string,
  extra: { tipo?: TipoMovimiento; unidad?: UnidadPrincipal; conCarga?: boolean } = {},
): EjercicioConVideo {
  return {
    clave,
    nombre,
    descripcion,
    tipo: extra.tipo ?? 'fuerza',
    unidad: extra.unidad ?? 'repeticiones',
    equipamiento: [equipamiento],
    conCarga: extra.conCarga ?? false,
  }
}

const SIN = 'Sin equipamiento'

export const EJERCICIOS_CON_VIDEO: EjercicioConVideo[] = [
  // Fuerza con carga
  e('sentadilla-barra', 'Sentadilla con barra', 'Hombre haciendo sentadilla con barra', 'Barra', { conCarga: true }),
  e('peso-muerto-barra', 'Peso muerto con barra', 'Hombre haciendo peso muerto con barra', 'Barra', { conCarga: true }),
  e('barra-sobre-cabeza', 'Barra sobre la cabeza', 'Hombre llevando una barra desde el piso hasta arriba de la cabeza', 'Barra', { conCarga: true }),
  e('press-hombros-mancuernas', 'Press de hombros con mancuernas', 'Hombre haciendo press de hombros con mancuernas', 'Peso libre', { conCarga: true }),
  e('prensa', 'Prensa de piernas', 'Hombre haciendo prensa de piernas', 'Máquina', { conCarga: true }),
  e('press-pecho-maquina', 'Press de pecho en máquina', 'Hombre haciendo press de pecho en máquina', 'Máquina', { conCarga: true }),
  e('remo-sentado', 'Remo sentado', 'Hombre haciendo remo sentado en polea', 'Máquina', { conCarga: true }),
  // Peso corporal
  e('dominadas', 'Dominadas', 'Hombre haciendo dominadas', 'Barra de dominadas'),
  e('sentadilla-sumo', 'Sentadilla sumo', 'Hombre haciendo sentadilla sumo', SIN),
  e('zancada-lateral', 'Zancada lateral', 'Hombre haciendo zancadas laterales', SIN),
  e('estocada-atras', 'Estocada atrás', 'Hombre haciendo estocadas hacia atrás', SIN),
  e('patada-gluteo', 'Patada de glúteo', 'Hombre haciendo patadas de glúteo en cuadrupedia', SIN),
  e('puente-gluteos-banda', 'Puente de glúteos con banda', 'Hombre haciendo puente de glúteos con una banda en las rodillas', 'Banda elástica'),
  e('elevacion-pierna-lateral', 'Elevación lateral de pierna', 'Hombre acostado de lado elevando una pierna', SIN),
  // Zona media
  e('crunch', 'Crunch', 'Hombre haciendo crunch abdominal en una colchoneta', SIN),
  e('abdominales', 'Abdominales', 'Hombre haciendo abdominales en una colchoneta', SIN),
  e('bicicleta-abdominal', 'Bicicleta abdominal', 'Hombre haciendo bicicleta abdominal', SIN),
  e('v-ups', 'V-ups', 'Hombre haciendo V-ups en una colchoneta', SIN),
  e('tijeras', 'Tijeras', 'Hombre acostado haciendo tijeras con las piernas', SIN),
  e('elevacion-piernas', 'Elevación de piernas', 'Hombre acostado elevando las piernas', SIN),
  e('superman', 'Superman', 'Hombre boca abajo elevando brazos y piernas', SIN),
  e('plancha-lateral', 'Plancha lateral', 'Hombre sosteniendo una plancha lateral', SIN, { unidad: 'segundos' }),
  e('plancha-dinamica', 'Plancha dinámica', 'Hombre en plancha moviendo la cadera', SIN),
  // Acondicionamiento
  e('jumping-jacks', 'Jumping jacks', 'Hombre haciendo jumping jacks', SIN),
  e('salto-cuerda', 'Salto de cuerda', 'Hombre saltando la cuerda', 'Cuerda de saltar', { unidad: 'segundos' }),
  e('battle-ropes', 'Battle ropes', 'Hombre trabajando con cuerdas de batalla, de frente', 'Cuerdas de batalla', { unidad: 'segundos' }),
  e('battle-ropes-lateral', 'Battle ropes (vista lateral)', 'Hombre trabajando con cuerdas de batalla, de costado', 'Cuerdas de batalla', { unidad: 'segundos' }),
  // Movilidad
  e('circulos-brazos', 'Círculos de brazos', 'Hombre haciendo círculos con los brazos', SIN, { tipo: 'movilidad' }),
  e('cobra-perro', 'Cobra a perro boca abajo', 'Hombre pasando de cobra a perro boca abajo', SIN, { tipo: 'movilidad' }),
  e('estiramiento-lateral', 'Estiramiento lateral sentado', 'Hombre sentado estirando el costado del tronco', SIN, { tipo: 'movilidad', unidad: 'segundos' }),
  e('estiramiento-sentado', 'Estiramiento sentado', 'Hombre sentado estirando piernas y espalda', SIN, { tipo: 'movilidad', unidad: 'segundos' }),
]
