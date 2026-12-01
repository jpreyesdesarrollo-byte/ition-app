import type { Modalidad, SesionPlanificada, TipoBloque } from '@/domain/hibrido/modelos'
import { conBloques, copiarPlan, nuevoBloque, nuevoPlan } from '@/domain/hibrido/plan'
import type { Id } from '@/domain/modelos'
import { nuevoId } from '@/lib/ids'

/** Bloques con los que arranca una sesión nueva, según su modalidad (vacíos: el entrenador los completa). */
const INICIALES: Record<Modalidad, TipoBloque[]> = {
  strength: ['warmup', 'strength', 'cooldown'],
  hybrid: ['warmup', 'circuit', 'cooldown'],
  mixed: ['warmup', 'circuit', 'strength', 'cooldown'],
}

export function crearSesionNueva(p: { entrenadorId: Id; modalidad: Modalidad; esPlantilla?: boolean }): SesionPlanificada {
  const plan = nuevoPlan({ id: nuevoId(), entrenadorId: p.entrenadorId, modalidad: p.modalidad, ahora: new Date(), esPlantilla: p.esPlantilla ?? false })
  const bloques = INICIALES[p.modalidad].map((t) => nuevoBloque(nuevoId(), t))
  // En híbridas y combinadas, el circuito es el bloque clave.
  return conBloques(
    plan,
    bloques.map((b) => (b.tipo === 'circuit' ? { ...b, destacado: true } : b)),
  )
}

export function crearDesde(origen: SesionPlanificada, p: { entrenadorId: Id; esPlantilla: boolean }): SesionPlanificada {
  const copia = copiarPlan(origen, { id: nuevoId(), nuevoId, ahora: new Date(), esPlantilla: p.esPlantilla, entrenadorId: p.entrenadorId })
  return p.esPlantilla && !origen.esPlantilla ? { ...copia, titulo: origen.titulo } : copia
}
