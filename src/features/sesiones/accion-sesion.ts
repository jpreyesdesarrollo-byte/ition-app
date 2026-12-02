import type { EstadoDia } from '@/domain/semana'

/**
 * Texto del botón principal según el estado de la sesión de esa fecha.
 * Lo comparten el Inicio y el Detalle de rutina. En descanso no hay botón.
 * Si la fecha todavía no llegó (`disponible` en falso), el botón solo lleva
 * a ver la rutina: no se empieza antes de tiempo.
 */
export function etiquetaAccionSesion(
  estado: EstadoDia,
  disponible = true,
  { corta = false }: { corta?: boolean } = {},
): string | null {
  if (!disponible && estado === 'programado') return 'Ver rutina'
  // En Inicio el botón va al lado de la duración y los ejercicios: solo el verbo.
  const verbo = (v: string) => (corta ? v : `${v} entrenamiento`)
  switch (estado) {
    case 'completado':
      return 'Ver resumen'
    case 'en_curso':
      return verbo('Continuar')
    case 'programado':
      return verbo('Comenzar')
    case 'no_realizado':
      return verbo('Registrar')
    case 'descanso':
      return null
  }
}
