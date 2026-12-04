import type { Id } from '@/domain/modelos'
import { idDeSuelto } from '@/features/catalogo/convertir'
import type { FechaISO } from '@/lib/fechas'

/**
 * Rutas de la experiencia del cliente que reciben datos. Desde cualquier
 * pantalla (Inicio, Entrenamientos) se llega con estas funciones, nunca
 * armando la dirección a mano.
 */

/**
 * Detalle de un día de entrenamiento de una rutina asignada. Con `fecha`,
 * muestra el estado de la sesión de ese día; sin fecha, la rutina como
 * plantilla (por ejemplo, desde Entrenamientos).
 */
export function rutaDetalleRutina(asignacionId: Id, diaId: Id, fecha?: FechaISO): string {
  const base = `/cliente/rutina/${encodeURIComponent(asignacionId)}/${encodeURIComponent(diaId)}`
  return fecha ? `${base}?fecha=${fecha}` : base
}

/**
 * Entrenamiento activo de ese día en esa fecha: abre la sesión en curso o
 * crea una nueva.
 */
export function rutaEntrenamientoActivo(asignacionId: Id, diaId: Id, fecha: FechaISO): string {
  return `/cliente/entrenar/${encodeURIComponent(asignacionId)}/${encodeURIComponent(diaId)}?fecha=${fecha}`
}

/** Resumen de una sesión terminada. */
export function rutaResumen(sesionId: Id): string {
  return `/cliente/resumen/${encodeURIComponent(sesionId)}`
}

/** Mi programa: la planificación de una asignación. */
export function rutaPrograma(asignacionId: Id): string {
  return `/cliente/programa/${encodeURIComponent(asignacionId)}`
}

/** Entrenamientos: el entrenamiento que toca y los próximos. */
export function rutaEntrenamientos(): string {
  return '/cliente/entrenamientos'
}

/** Entrenar › Ejercicios: la biblioteca de ejercicios del club, con la búsqueda en la dirección. */
export function rutaEjercicios(f: { q?: string; zona?: string } = {}): string {
  const q = new URLSearchParams()
  if (f.q) q.set('q', f.q)
  if (f.zona) q.set('zona', f.zona)
  const texto = q.toString()
  return texto ? `/cliente/entrenamientos/ejercicios?${texto}` : '/cliente/entrenamientos/ejercicios'
}

/** La ficha de un ejercicio de la biblioteca (video, cómo se hace y qué tener en cuenta). */
export function rutaEjercicio(id: string): string {
  return `/cliente/ejercicio/${encodeURIComponent(id)}`
}

/** Historial de entrenamientos (por ahora, la ruta y su lugar en la navegación). */
export function rutaHistorial(): string {
  return '/cliente/entrenamientos/historial'
}

/** Sesión por bloques (híbrida) asignada: el resumen de sus bloques. */
export function rutaSesionHibrida(asignacionId: Id): string {
  return `/cliente/hibrido/${encodeURIComponent(asignacionId)}`
}

/** Ejecución de una sesión por bloques: la abre o la retoma. */
export function rutaEntrenarHibrido(asignacionId: Id): string {
  return `/cliente/hibrido/${encodeURIComponent(asignacionId)}/entrenar`
}

/** Resultado de una sesión por bloques terminada. */
export function rutaResultadoHibrido(ejecucionId: Id): string {
  return `/cliente/hibrido/resultado/${encodeURIComponent(ejecucionId)}`
}

/** Acceso al club con el QR. */
export function rutaAcceso(): string {
  return '/cliente/acceso'
}

/** Elegir un plan precargado: días por semana → planes → detalle. */
export function rutaElegirPlan(dias?: number, planId?: Id): string {
  const q = new URLSearchParams()
  if (dias) q.set('dias', String(dias))
  if (planId) q.set('plan', planId)
  const texto = q.toString()
  return texto ? `/cliente/elegir-plan?${texto}` : '/cliente/elegir-plan'
}

/**
 * «¿Hoy otra cosa?» en tres pasos: zonas → tiempo y equipo → resultados. El paso
 * sale de lo que ya está elegido en la dirección.
 */
export function rutaEntrenarHoy(f: { zonas?: readonly string[]; minutos?: number; equipo?: string } = {}): string {
  const q = new URLSearchParams()
  if (f.zonas?.length) q.set('zonas', f.zonas.join(','))
  if (f.minutos) q.set('min', String(f.minutos))
  if (f.equipo) q.set('equipo', f.equipo)
  const texto = q.toString()
  return texto ? `/cliente/entrenar-hoy?${texto}` : '/cliente/entrenar-hoy'
}

/** «¿Hoy querés hacer otra cosa?»: los entrenamientos sueltos. */
export function rutaSueltos(): string {
  return '/cliente/sueltos'
}

/** Un entrenamiento suelto en el mismo detalle de siempre, listo para entrenarlo hoy. */
export function rutaSuelto(sueltoId: Id, fecha: FechaISO): string {
  return rutaDetalleRutina(idDeSuelto(sueltoId), `${sueltoId}-d1`, fecha)
}
