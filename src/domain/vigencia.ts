import type { FechaISO } from '@/lib/fechas'
import type { AsignacionRutina } from './modelos'

/*
 * Vigencia de un programa (una asignación de rutina): la única regla que usan
 * Inicio, Mi programa y Progreso para saber en qué estado está un programa y
 * si tiene entrenamientos en una fecha. Combina sus fechas con el estado que
 * cargó el entrenador, sin cambiar ninguno de los dos.
 */

export type EstadoPrograma =
  /** Todavía no llegó su fecha de inicio. */
  | 'pendiente'
  /** En curso. */
  | 'activo'
  /** El entrenador lo pausó. */
  | 'pausado'
  /** Pasó su fecha de fin o el entrenador lo dio por terminado. */
  | 'finalizado'

/** Si la fecha está dentro del período del programa (sus fechas, no su estado). */
export function dentroDelPrograma(a: AsignacionRutina, fecha: FechaISO): boolean {
  return fecha >= a.fechaInicio && (a.fechaFin === null || fecha <= a.fechaFin)
}

/** Estado del programa hoy. */
export function estadoDelPrograma(a: AsignacionRutina, hoy: FechaISO): EstadoPrograma {
  if (a.estado === 'finalizada') return 'finalizado'
  if (a.fechaFin !== null && hoy > a.fechaFin) return 'finalizado'
  if (a.estado === 'pausada') return 'pausado'
  if (hoy < a.fechaInicio) return 'pendiente'
  return 'activo'
}

/**
 * Si el programa tiene entrenamientos en esa fecha.
 * - Días pasados: alcanza con que estén dentro de su período. El estado de
 *   hoy no reescribe lo que ya pasó: un programa que hoy está pausado o
 *   finalizado sigue contando las semanas en que estuvo en marcha.
 * - Hoy y días futuros: además, el programa no puede estar pausado ni
 *   finalizado (un programa por empezar sí programa sus días).
 */
export function programaVigenteEn(a: AsignacionRutina, fecha: FechaISO, hoy: FechaISO): boolean {
  if (!dentroDelPrograma(a, fecha)) return false
  if (fecha < hoy) return true
  const estado = estadoDelPrograma(a, hoy)
  return estado === 'activo' || estado === 'pendiente'
}

/** Programas que se muestran como propios: los que no terminaron (por empezar, en curso o pausados). */
export function programasEnCurso<T extends AsignacionRutina>(asignaciones: readonly T[], hoy: FechaISO): T[] {
  return asignaciones.filter((a) => estadoDelPrograma(a, hoy) !== 'finalizado')
}
