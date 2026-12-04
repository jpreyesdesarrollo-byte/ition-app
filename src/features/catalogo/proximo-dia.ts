import type { AsignacionRutina, Id } from '@/domain/modelos'
import { queToca } from '@/domain/seguimiento'
import type { SesionActiva } from '@/domain/sesion-activa'

/**
 * El día que toca de un plan elegido por el socio: el que sigue al último que
 * registró de ese plan, dando la vuelta al final. Sin sesiones, el primero.
 * Solo cuentan las sesiones terminadas de ese plan: un suelto no lo mueve.
 * Es la regla «en orden» de `queToca`.
 */
export function proximoDia(
  plan: Pick<AsignacionRutina, 'id'> & { plantilla: { dias: { id: Id }[] } },
  sesiones: readonly Pick<SesionActiva, 'asignacionId' | 'diaId' | 'estado' | 'finalizadaEn' | 'fecha'>[],
): Id {
  const a = { ...plan, calendario: [], seguimiento: 'orden' } as unknown as AsignacionRutina
  return queToca(a, sesiones, new Date()).diaId
}
