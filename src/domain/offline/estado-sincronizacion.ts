import type { EstadoOperacion } from './operaciones'

/**
 * Lo que la interfaz muestra sobre la sincronización. Sale de la cola real:
 * mientras no exista la implementación, la app no muestra este estado.
 */
export type EstadoSincronizacion =
  | { tipo: 'al_dia' }
  | { tipo: 'sin_conexion'; pendientes: number }
  | { tipo: 'pendiente'; pendientes: number }
  | { tipo: 'sincronizando'; pendientes: number }
  | { tipo: 'requiere_atencion'; errores: number; conflictos: number }

export function estadoSincronizacion(
  conteo: Record<EstadoOperacion, number>,
  enLinea: boolean,
): EstadoSincronizacion {
  const pendientes = conteo.pendiente + conteo.enviando + conteo.error
  // Un conflicto lo decide una persona: se avisa antes que cualquier otra cosa.
  // Los errores se reintentan solos y cuentan como pendientes.
  if (conteo.conflicto > 0) return { tipo: 'requiere_atencion', errores: conteo.error, conflictos: conteo.conflicto }
  if (!enLinea) return { tipo: 'sin_conexion', pendientes }
  if (conteo.enviando > 0) return { tipo: 'sincronizando', pendientes }
  if (pendientes > 0) return { tipo: 'pendiente', pendientes }
  return { tipo: 'al_dia' }
}
