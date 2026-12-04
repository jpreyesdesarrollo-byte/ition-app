import { aFechaISO, diaSemanaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import type { AsignacionRutina, Id } from './modelos'
import type { SesionActiva } from './sesion-activa'

/**
 * Cómo sigue el socio su rutina (0030 del panel):
 * - orden: le toca el día que sigue al último que registró de esa rutina; sin
 *   días «no realizados». Es lo que se usa por defecto.
 * - dias_fijos: cada día de la rutina tiene su día de la semana (el calendario);
 *   se sugiere el de hoy o el próximo, y se puede hacer otro día igual.
 * Los entrenamientos sueltos no cuentan: son de otra asignación (`suelto:<id>`).
 */
export type Seguimiento = 'orden' | 'dias_fijos'

export function seguimientoDe(a: Pick<AsignacionRutina, 'seguimiento' | 'calendario'>): Seguimiento {
  return a.seguimiento ?? (a.calendario.length > 0 ? 'dias_fijos' : 'orden')
}

type Sesion = Pick<SesionActiva, 'asignacionId' | 'diaId' | 'estado' | 'finalizadaEn' | 'fecha'>

export interface QueToca {
  diaId: Id
  /** Posición del día en la rutina (1 = el primero). */
  numero: number
  total: number
  /** Con días fijos, la fecha que le corresponde (hoy o la próxima); en orden, null. */
  fecha: FechaISO | null
}

/** Último día completado de esa asignación (un suelto o una sesión abandonada no cuentan). */
function ultimoDia(a: Pick<AsignacionRutina, 'id' | 'plantilla'>, sesiones: readonly Sesion[]): Id | null {
  const dias = a.plantilla.dias.map((d) => d.id)
  const ultima = sesiones
    .filter((s) => s.asignacionId === a.id && s.estado === 'completada' && dias.includes(s.diaId))
    .sort((x, y) => (y.finalizadaEn ?? y.fecha).localeCompare(x.finalizadaEn ?? x.fecha))[0]
  return ultima?.diaId ?? null
}

/** Índice del día que sigue en orden (dando la vuelta al final). */
function indiceEnOrden(a: Pick<AsignacionRutina, 'id' | 'plantilla'>, sesiones: readonly Sesion[]): number {
  const dias = a.plantilla.dias.map((d) => d.id)
  const ultimo = ultimoDia(a, sesiones)
  return ultimo === null ? 0 : (dias.indexOf(ultimo) + 1) % dias.length
}

export function queToca(a: AsignacionRutina, sesiones: readonly Sesion[], hoy: Date): QueToca {
  const dias = a.plantilla.dias
  const total = dias.length
  if (seguimientoDe(a) === 'dias_fijos') {
    for (let k = 0; k < 7; k++) {
      const f = sumarDias(hoy, k)
      const cita = a.calendario.find((c) => c.diaSemana === diaSemanaISO(f))
      const i = cita ? dias.findIndex((d) => d.id === cita.diaId) : -1
      if (i >= 0) return { diaId: dias[i]!.id, numero: i + 1, total, fecha: aFechaISO(f) }
    }
  }
  const i = total ? indiceEnOrden(a, sesiones) : 0
  return { diaId: dias[i]?.id ?? '', numero: total ? i + 1 : 0, total, fecha: null }
}

export interface DiaDelCiclo {
  diaId: Id
  estado: 'hecho' | 'sigue' | 'pendiente'
}

/** La vuelta actual de la rutina en orden: lo hecho, el que sigue y lo que falta. */
export function cicloEnOrden(a: Pick<AsignacionRutina, 'id' | 'plantilla'>, sesiones: readonly Sesion[]): DiaDelCiclo[] {
  const dias = a.plantilla.dias.map((d) => d.id)
  const sigue = dias.length ? indiceEnOrden(a, sesiones) : -1
  const hechos = new Set(sesiones.filter((s) => s.asignacionId === a.id && s.estado === 'completada').map((s) => s.diaId))
  return dias.map((diaId, i) => ({
    diaId,
    estado: i === sigue ? 'sigue' : i < sigue && hechos.has(diaId) ? 'hecho' : 'pendiente',
  }))
}

/** Cuántos entrenamientos de la rutina se esperan por semana. */
export function metaSemanal(a: Pick<AsignacionRutina, 'seguimiento' | 'calendario' | 'plantilla'>): number {
  return seguimientoDe(a) === 'dias_fijos' ? a.calendario.length : Math.min(a.plantilla.dias.length, 7)
}
