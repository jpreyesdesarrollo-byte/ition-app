import type { AsignacionRutina, Cliente, DiaEntrenamiento, EjercicioAsignado, PlantillaRutina } from '@/domain/modelos'
import { recurso } from '@/lib/recursos'

/**
 * DATOS DE DEMOSTRACIÓN. Ficticios: ninguna persona ni dato real.
 * Solo se usan con VITE_APP_MODO=demo. Los componentes no los conocen:
 * llegan por los repositorios de cada feature.
 *
 * Fotos: viven en public/media/demo/. Son PROVISORIAS: salen de las imágenes de
 * referencia de Juan Pablo (14/11), recortadas, sin el texto y ampliadas.
 * Se reemplazan dejando el
 * archivo nuevo con el mismo nombre. Con `foto: null` se usa la foto de
 * respaldo de la marca.
 */

export const PERFIL_DEMO = {
  usuarioId: 'demo-perfil-cliente',
  nombre: 'Martín Suárez',
  foto: recurso('/media/demo/avatar.webp'),
  rol: 'cliente',
} as const

export const CLIENTE_DEMO: Cliente = {
  id: '6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a01',
  entrenadorId: '6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a00',
  perfilId: PERFIL_DEMO.usuarioId,
  nombre: 'Martín Suárez',
  objetivo: 'Ganar fuerza y sostener tres entrenamientos por semana.',
}

type Extra = Partial<Pick<EjercicioAsignado, 'medida' | 'duracionSegundos' | 'porLado' | 'conPeso'>> & {
  /** Carga sugerida en kg. Sin carga: el ejercicio no lleva peso. */
  kg?: number
  claveFoto?: string
}

let secuencia = 0
function ej(nombre: string, series: number, min: number, max: number, descanso: number, extra: Extra = {}): EjercicioAsignado {
  secuencia++
  const { kg, claveFoto, ...resto } = extra
  return {
    id: `demo-ea-${secuencia}`,
    ejercicio: { id: `demo-ej-${secuencia}`, nombre, claveFoto: claveFoto ?? null },
    orden: secuencia,
    series,
    repeticionesMin: min,
    repeticionesMax: max,
    descansoSegundos: descanso,
    cargaSugerida: kg ?? null,
    unidadCarga: kg !== undefined ? 'kg' : null,
    conPeso: kg !== undefined,
    ...resto,
  }
}

const inferior: DiaEntrenamiento = {
  id: 'demo-dia-inferior',
  nombre: 'Piernas',
  enfoque: 'Fuerza',
  categoria: 'fuerza-tren-inferior',
  notas: 'Bajá controlado en el peso muerto rumano y frená si sentís la zona lumbar.',
  ejercicios: [
    ej('Sentadilla goblet', 4, 8, 10, 90, { kg: 20, claveFoto: 'sentadilla-goblet' }),
    ej('Peso muerto rumano', 4, 8, 10, 90, { kg: 50, claveFoto: 'peso-muerto-rumano' }),
    ej('Zancadas', 3, 10, 12, 75, { porLado: true, claveFoto: 'zancadas' }),
    ej('Puente de glúteos', 3, 12, 15, 60, { kg: 40, claveFoto: 'puente-gluteos' }),
    ej('Plancha frontal', 3, 40, 40, 45, { medida: 'tiempo', duracionSegundos: 40, claveFoto: 'plancha-frontal' }),
  ],
}

const superior: DiaEntrenamiento = {
  id: 'demo-dia-superior',
  nombre: 'Torso',
  enfoque: 'Fuerza',
  categoria: 'fuerza-tren-superior',
  ejercicios: [
    ej('Press de banca', 4, 8, 12, 90, { kg: 60, claveFoto: 'press-banca' }),
    ej('Remo con mancuerna', 4, 10, 12, 75, { kg: 22, porLado: true, claveFoto: 'remo-mancuerna' }),
    ej('Press militar', 3, 8, 10, 90, { kg: 35, claveFoto: 'press-militar' }),
    ej('Jalón al pecho', 3, 10, 12, 75, { kg: 45, claveFoto: 'jalon-pecho' }),
    ej('Elevaciones laterales', 3, 12, 15, 60, { kg: 8, claveFoto: 'elevaciones-laterales' }),
    ej('Curl de bíceps', 2, 12, 15, 45, { kg: 10, claveFoto: 'curl-biceps' }),
  ],
}

const completo: DiaEntrenamiento = {
  id: 'demo-dia-completo',
  nombre: 'Cuerpo completo',
  enfoque: 'Fuerza y potencia',
  categoria: 'fuerza-cuerpo-completo',
  ejercicios: [
    ej('Peso muerto con barra hexagonal', 4, 5, 6, 120, { kg: 80 }),
    ej('Flexiones', 3, 10, 12, 60, { claveFoto: 'flexiones' }),
    ej('Sentadilla búlgara', 3, 8, 10, 75, { kg: 14, porLado: true }),
    ej('Remo invertido', 3, 10, 12, 60),
    ej('Paseo del granjero', 3, 40, 40, 60, { kg: 24, medida: 'tiempo', duracionSegundos: 40 }),
  ],
}

const movilidad: DiaEntrenamiento = {
  id: 'demo-dia-movilidad',
  nombre: 'Movilidad activa',
  enfoque: 'Movilidad y core',
  categoria: 'movilidad',
  ejercicios: [
    ej('Gato y camello', 2, 10, 10, 30),
    ej('Rotación de cadera 90/90', 2, 8, 8, 30, { porLado: true }),
    ej('Dead bug', 3, 10, 12, 45, { porLado: true }),
    ej('Pallof press', 3, 10, 12, 45, { kg: 8, porLado: true }),
    ej('Rotación torácica', 2, 8, 8, 30, { porLado: true, claveFoto: 'rotacion-toracica' }),
  ],
}

const fuerzaEsencial: PlantillaRutina = {
  id: 'demo-plantilla-fuerza',
  nombre: 'Fuerza',
  descripcion: 'Tres días de fuerza con progresión de cargas, pensados para construir una base sólida.',
  foto: recurso('/media/demo/fuerza.webp'),
  dias: [inferior, superior, completo],
}

const movilidadCore: PlantillaRutina = {
  id: 'demo-plantilla-movilidad',
  nombre: 'Movilidad',
  descripcion: 'Una sesión liviana para moverse mejor y fortalecer la zona media.',
  // Sin foto propia: usa la de la biblioteca (categoría movilidad).
  foto: null,
  dias: [movilidad],
}

export const ASIGNACIONES_DEMO: AsignacionRutina[] = [
  {
    id: 'demo-asignacion-fuerza',
    clienteId: CLIENTE_DEMO.id,
    plantilla: fuerzaEsencial,
    fechaInicio: '2026-01-05',
    fechaFin: null,
    estado: 'activa',
    // En orden (0030): el calendario queda para el historial de la demo y para `?escenario=dias-fijos`.
    seguimiento: 'orden',
    calendario: [
      { diaSemana: 1, diaId: inferior.id },
      { diaSemana: 3, diaId: superior.id },
      { diaSemana: 5, diaId: completo.id },
    ],
  },
  {
    id: 'demo-asignacion-movilidad',
    clienteId: CLIENTE_DEMO.id,
    plantilla: movilidadCore,
    // Bloque de 8 semanas: muestra un programa con duración definida.
    fechaInicio: '2026-10-19',
    fechaFin: '2026-12-13',
    estado: 'activa',
    calendario: [{ diaSemana: 6, diaId: movilidad.id }],
  },
]
