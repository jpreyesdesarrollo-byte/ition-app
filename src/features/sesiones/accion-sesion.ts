import type { EstadoDia } from '@/domain/semana'

/**
 * Texto del botón principal según el estado de la sesión de esa fecha.
 * Lo comparten el Inicio y el Detalle de rutina. En descanso no hay botón.
 * Si la fecha todavía no llegó (`disponible` en falso), el botón solo lleva
 * a ver la rutina: no se empieza antes de tiempo.
 */
export function etiquetaAccionSesion(estado: EstadoDia, disponible = true): string | null {
  if (!disponible && estado === 'programado') return 'Ver rutina'
  switch (estado) {
    case 'completado':
      return 'Ver resumen'
    case 'en_curso':
      return 'Continuar entrenamiento'
    case 'programado':
      return 'Comenzar entrenamiento'
    case 'no_realizado':
      return 'Registrar entrenamiento'
    case 'descanso':
      return null
  }
}
