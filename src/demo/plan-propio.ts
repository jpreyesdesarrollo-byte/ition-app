import type { AsignacionRutina, DiaSemana, Id } from '@/domain/modelos'
import { plantillaDeCatalogo, type ItemCatalogo } from '@/features/catalogo/convertir'
import type { FechaISO } from '@/lib/fechas'

/**
 * Demo: el plan que eligió el socio queda en el dispositivo (en la app real,
 * en la base con elegir_mi_plan). Se guarda el plan entero, como la versión que
 * conserva la base: si el catálogo cambia o lo sacan, el socio sigue con el suyo.
 */
const clave = (clienteId: Id) => `ition.plan-propio.${clienteId}`

export function leerPlanPropio(clienteId: Id): { planId: Id; desde: FechaISO; plan?: ItemCatalogo } | null {
  try {
    return JSON.parse(window.localStorage.getItem(clave(clienteId)) ?? 'null')
  } catch {
    return null
  }
}

export function guardarPlanPropio(clienteId: Id, plan: ItemCatalogo, desde: FechaISO) {
  try {
    window.localStorage.setItem(clave(clienteId), JSON.stringify({ planId: plan.id, desde, plan }))
  } catch {
    throw new Error('No pudimos guardar tu plan en este dispositivo.')
  }
}

/** Días sugeridos de la semana según cuántos tiene el plan (los puede cambiar entrenando otro día). */
const SUGERIDOS: Record<number, DiaSemana[]> = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5] }

export function asignacionPropia(item: ItemCatalogo, clienteId: Id, desde: FechaISO): AsignacionRutina {
  const plantilla = plantillaDeCatalogo(item)
  const sugeridos = SUGERIDOS[plantilla.dias.length] ?? []
  return {
    id: `propio-${item.id}`,
    clienteId,
    plantilla,
    fechaInicio: desde,
    fechaFin: null,
    estado: 'activa',
    calendario: plantilla.dias.flatMap((d, i) => (sugeridos[i] ? [{ diaSemana: sugeridos[i], diaId: d.id }] : [])),
    origen: 'socio',
  }
}
