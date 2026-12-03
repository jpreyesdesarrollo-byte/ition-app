import type { AsignacionRutina, Id } from '@/domain/modelos'
import type { SesionActiva } from '@/domain/sesion-activa'

/**
 * El día que toca de un plan elegido por el socio: el que sigue al último que
 * registró de ese plan, dando la vuelta al final. Sin sesiones, el primero.
 * Solo cuentan las sesiones terminadas de ese plan: un suelto no lo mueve.
 */
export function proximoDia(
  plan: Pick<AsignacionRutina, 'id'> & { plantilla: { dias: { id: Id }[] } },
  sesiones: readonly Pick<SesionActiva, 'asignacionId' | 'diaId' | 'estado' | 'finalizadaEn' | 'fecha'>[],
): Id {
  const dias = plan.plantilla.dias.map((d) => d.id)
  const ultima = sesiones
    .filter((s) => s.asignacionId === plan.id && s.estado === 'completada' && dias.includes(s.diaId))
    .sort((a, b) => (b.finalizadaEn ?? b.fecha).localeCompare(a.finalizadaEn ?? a.fecha))[0]
  if (!ultima) return dias[0] ?? ''
  return dias[(dias.indexOf(ultima.diaId) + 1) % dias.length] ?? dias[0] ?? ''
}
