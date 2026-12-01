import type { AsignacionRutina, CategoriaEntrenamiento, DiaEntrenamiento, EjercicioAsignado, PlantillaRutina } from './modelos'

/** Segundos que se estiman por repetición (tiempo bajo tensión promedio). */
export const SEGUNDOS_POR_REPETICION = 4
/** Margen por ejercicio para preparar el equipo y cambiar de estación. */
export const SEGUNDOS_TRANSICION = 60

function segundosDeEjercicio(e: EjercicioAsignado): number {
  const reps = (e.repeticionesMin + e.repeticionesMax) / 2
  const trabajo = e.series * reps * SEGUNDOS_POR_REPETICION
  const descansos = Math.max(0, e.series - 1) * e.descansoSegundos
  return trabajo + descansos + SEGUNDOS_TRANSICION
}

/**
 * Duración estimada de un día de entrenamiento, redondeada a 5 minutos.
 * Es una estimación a partir de lo planificado, no un dato registrado.
 */
export function estimarDuracionMinutos(dia: Pick<DiaEntrenamiento, 'ejercicios'>): number {
  if (dia.ejercicios.length === 0) return 0
  const total = dia.ejercicios.reduce((s, e) => s + segundosDeEjercicio(e), 0)
  return Math.max(5, Math.round(total / 60 / 5) * 5)
}

export function cantidadEjercicios(dia: Pick<DiaEntrenamiento, 'ejercicios'>): number {
  return dia.ejercicios.length
}

/**
 * Categoría de una rutina completa: la de sus días, si todos comparten la
 * misma. Una rutina que mezcla categorías (por ejemplo, piernas y torso) no
 * tiene una sola, y conserva su foto propia.
 */
export function categoriaDeRutina(plantilla: Pick<PlantillaRutina, 'dias'>): CategoriaEntrenamiento | null {
  const categorias = new Set(plantilla.dias.map((d) => d.categoria ?? null))
  if (categorias.size !== 1) return null
  return [...categorias][0] ?? null
}

/**
 * Categoría de la portada de un programa: la de todos sus días si es una
 * sola; si mezcla categorías, la del primer día de la semana que tiene
 * entrenamiento. Así la portada sale de la biblioteca y sigue la preferencia
 * visual; null si ningún día tiene categoría (se usa la foto del programa).
 */
export function categoriaDePortada(a: Pick<AsignacionRutina, 'plantilla' | 'calendario'>): CategoriaEntrenamiento | null {
  const unica = categoriaDeRutina(a.plantilla)
  if (unica) return unica
  for (const c of [...a.calendario].sort((x, y) => x.diaSemana - y.diaSemana)) {
    const categoria = a.plantilla.dias.find((d) => d.id === c.diaId)?.categoria
    if (categoria) return categoria
  }
  return null
}
