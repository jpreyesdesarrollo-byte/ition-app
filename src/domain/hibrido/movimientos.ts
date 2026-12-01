import type { MovimientoBiblioteca, TipoMovimiento } from './modelos'

/**
 * Biblioteca híbrida de la plataforma: la carrera y las ocho estaciones de
 * una carrera tipo HYROX, más tres movimientos de entrada en calor y vuelta
 * a la calma. Los ids son estables: fotos, pasos y resultados se vinculan
 * con ellos.
 *
 * `referenciaCompetencia` es el dato del formato de carrera (8 tramos de
 * 1 km de carrera y 8 estaciones). Es solo una referencia: cada sesión usa
 * las distancias que planifique el entrenador. Pesos y alturas no figuran
 * acá porque dependen de la división y del reglamento vigente.
 */
export const MOVIMIENTOS_HIBRIDOS: readonly MovimientoBiblioteca[] = [
  {
    id: 'hx-carrera',
    nombre: 'Carrera',
    tipo: 'carrera',
    unidad: 'metros',
    equipamiento: ['Sin equipamiento'],
    conCarga: false,
    instrucciones: 'Postura erguida con leve inclinación hacia adelante, braceo alternado y relajado, pisada corta y cadencia constante.',
    referenciaCompetencia: { valor: 1000, unidad: 'm', tramos: 8 },
    origen: 'hibrido',
  },
  {
    id: 'hx-skierg',
    nombre: 'SkiErg',
    tipo: 'ergometro',
    unidad: 'metros',
    equipamiento: ['SkiErg'],
    conCarga: false,
    instrucciones: 'Tirón simultáneo de las dos manijas: brazos arriba, bisagra de cadera y empuje hacia abajo hasta las caderas; volvé controlado.',
    referenciaCompetencia: { valor: 1000, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-sled-push',
    nombre: 'Sled Push',
    tipo: 'estacion',
    unidad: 'metros',
    equipamiento: ['Trineo', 'Discos'],
    conCarga: true,
    instrucciones: 'Brazos firmes en los parantes, cuerpo inclinado y zancadas cortas y potentes, sin frenar entre pasos.',
    referenciaCompetencia: { valor: 50, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-sled-pull',
    nombre: 'Sled Pull',
    tipo: 'estacion',
    unidad: 'metros',
    equipamiento: ['Trineo', 'Discos', 'Cuerda'],
    conCarga: true,
    instrucciones: 'Pies firmes y cadera baja; tirá la cuerda mano sobre mano trayendo el trineo hasta la línea.',
    referenciaCompetencia: { valor: 50, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-burpee-broad-jump',
    nombre: 'Burpee Broad Jump',
    tipo: 'estacion',
    unidad: 'metros',
    equipamiento: ['Sin equipamiento'],
    conCarga: false,
    instrucciones: 'Burpee con el pecho al piso y, al levantarte, salto largo hacia adelante con los dos pies. Repetí desde donde caíste.',
    referenciaCompetencia: { valor: 80, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-remo',
    nombre: 'Remo ergómetro',
    tipo: 'ergometro',
    unidad: 'metros',
    equipamiento: ['Remo ergómetro'],
    conCarga: false,
    instrucciones: 'Secuencia piernas, cadera y brazos en el tirón; en la vuelta, brazos, cadera y piernas. Pies sujetos en los apoyos.',
    referenciaCompetencia: { valor: 1000, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-farmers-carry',
    nombre: 'Farmers Carry',
    tipo: 'estacion',
    unidad: 'metros',
    equipamiento: ['Kettlebells'],
    conCarga: true,
    instrucciones: 'Una pesa en cada mano, hombros abajo y tronco firme; pasos rápidos y cortos sin balancear las pesas.',
    referenciaCompetencia: { valor: 200, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-sandbag-lunges',
    nombre: 'Sandbag Lunges',
    tipo: 'estacion',
    unidad: 'metros',
    equipamiento: ['Sandbag'],
    conCarga: true,
    instrucciones: 'Bolsa sobre los hombros; estocadas caminando con la rodilla de atrás cerca del piso y el tronco erguido.',
    referenciaCompetencia: { valor: 100, unidad: 'm' },
    origen: 'hibrido',
  },
  {
    id: 'hx-wall-balls',
    nombre: 'Wall Balls',
    tipo: 'estacion',
    unidad: 'repeticiones',
    equipamiento: ['Balón medicinal', 'Pared con objetivo'],
    conCarga: true,
    instrucciones: 'Sentadilla completa con el balón al pecho y, al subir, lanzamiento al objetivo de la pared. Recibí el balón y bajá en el mismo movimiento.',
    referenciaCompetencia: { valor: 100, unidad: 'reps' },
    origen: 'hibrido',
  },
  {
    id: 'hx-trote-suave',
    nombre: 'Trote suave',
    tipo: 'carrera',
    unidad: 'segundos',
    equipamiento: ['Sin equipamiento'],
    conCarga: false,
    instrucciones: 'Ritmo cómodo, que permita conversar.',
    origen: 'hibrido',
  },
  {
    id: 'hx-caminata',
    nombre: 'Caminata',
    tipo: 'carrera',
    unidad: 'segundos',
    equipamiento: ['Sin equipamiento'],
    conCarga: false,
    instrucciones: 'Caminata tranquila para bajar las pulsaciones.',
    origen: 'hibrido',
  },
  {
    id: 'hx-movilidad',
    nombre: 'Movilidad',
    tipo: 'movilidad',
    unidad: 'segundos',
    equipamiento: ['Sin equipamiento'],
    conCarga: false,
    instrucciones: 'Movilidad articular suave de tobillos, caderas, columna y hombros.',
    origen: 'hibrido',
  },
]

/** Las ocho estaciones, en el orden de la carrera. */
export const ESTACIONES_EN_ORDEN = [
  'hx-skierg',
  'hx-sled-push',
  'hx-sled-pull',
  'hx-burpee-broad-jump',
  'hx-remo',
  'hx-farmers-carry',
  'hx-sandbag-lunges',
  'hx-wall-balls',
] as const

export const ETIQUETA_TIPO_MOVIMIENTO: Record<TipoMovimiento, string> = {
  carrera: 'Carrera',
  ergometro: 'Ergómetro',
  estacion: 'Estación',
  fuerza: 'Fuerza',
  movilidad: 'Movilidad',
}

export function movimientoPorId(lista: readonly MovimientoBiblioteca[], id: string): MovimientoBiblioteca | undefined {
  return lista.find((m) => m.id === id)
}

/** Filtro de la biblioteca: texto (sin tildes ni mayúsculas), tipo y equipamiento. */
export function filtrarMovimientos(
  lista: readonly MovimientoBiblioteca[],
  filtro: { texto?: string; tipo?: TipoMovimiento | null; equipamiento?: string | null },
): MovimientoBiblioteca[] {
  const normal = (t: string) =>
    t
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
  const texto = normal(filtro.texto?.trim() ?? '')
  return lista.filter(
    (m) =>
      (!texto || normal(m.nombre).includes(texto)) &&
      (!filtro.tipo || m.tipo === filtro.tipo) &&
      (!filtro.equipamiento || m.equipamiento.includes(filtro.equipamiento)),
  )
}
