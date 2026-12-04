import { aFechaISO, type FechaISO } from '@/lib/fechas'
import type { Id } from './modelos'
import { duracionMs, type Rango } from './progreso'
import { resumenDeEjercicio } from './resumen'
import type { SesionActiva } from './sesion-activa'

/*
 * Historial: los entrenamientos que se hicieron, con la fecha en que se
 * hicieron. La fecha programada (`sesion.fecha`) puede ser otra: si lo del
 * lunes se entrenó el martes, en el historial figura el martes.
 */

export interface EntradaHistorial {
  sesion: SesionActiva
  /** Día en que se empezó, en el huso del dispositivo. */
  fechaReal: FechaISO
  /** Duración real (sin las pausas); null si no se puede saber. */
  duracionMs: number | null
  /** Ejercicios con al menos una serie registrada. */
  ejercicios: number
  /** Programa al que pertenecía (su nombre en ese momento). */
  programaId: Id
  programa: string
}

/** El día en que se hizo una sesión (no el día que tenía programado). */
export function fechaDeRealizacion(s: SesionActiva): FechaISO {
  return aFechaISO(new Date(s.iniciadaEn))
}

const momento = (s: SesionActiva) => s.finalizadaEn ?? s.iniciadaEn

/**
 * Las sesiones completadas, una sola vez cada una (si llega repetida, vale
 * la versión más nueva), de la más reciente a la más antigua. Las de
 * programas pausados o finalizados se conservan: el historial no mira la
 * vigencia.
 */
export function entradasDelHistorial(sesiones: readonly SesionActiva[]): EntradaHistorial[] {
  const porId = new Map<Id, SesionActiva>()
  for (const s of sesiones) {
    if (s.estado !== 'completada') continue
    const previa = porId.get(s.id)
    if (!previa || s.version > previa.version) porId.set(s.id, s)
  }
  return [...porId.values()]
    .sort((a, b) => momento(b).localeCompare(momento(a)))
    .map((s) => ({
      sesion: s,
      fechaReal: fechaDeRealizacion(s),
      duracionMs: duracionMs(s),
      ejercicios: s.ejercicios.filter((e) => resumenDeEjercicio(e).estado !== 'omitido').length,
      programaId: s.asignacionId,
      programa: s.programa,
    }))
}

/** Programas que aparecen en el historial, con el nombre de su sesión más reciente. */
export function programasDelHistorial(entradas: readonly EntradaHistorial[]): { id: Id; nombre: string }[] {
  const vistos = new Map<Id, string>()
  for (const e of entradas) if (!vistos.has(e.programaId)) vistos.set(e.programaId, e.programa)
  return [...vistos].map(([id, nombre]) => ({ id, nombre }))
}

/** Entradas dentro del rango (por fecha real) y, si se elige, de un programa. */
export function filtrarHistorial(entradas: readonly EntradaHistorial[], rango: Rango, programaId: Id | null): EntradaHistorial[] {
  return entradas.filter((e) => e.fechaReal >= rango.desde && e.fechaReal <= rango.hasta && (!programaId || e.programaId === programaId))
}

/** Grupos por mes (AAAA-MM), en el mismo orden que las entradas. */
export function agruparPorMes(entradas: readonly EntradaHistorial[]): { mes: string; entradas: EntradaHistorial[] }[] {
  const grupos: { mes: string; entradas: EntradaHistorial[] }[] = []
  for (const e of entradas) {
    const mes = e.fechaReal.slice(0, 7)
    const ultimo = grupos.at(-1)
    if (ultimo?.mes === mes) ultimo.entradas.push(e)
    else grupos.push({ mes, entradas: [e] })
  }
  return grupos
}

/** Entrenamientos completados y tiempo entrenado (solo lo que tiene duración conocida). */
export function totalesDelHistorial(entradas: readonly EntradaHistorial[]): { completados: number; tiempoMs: number } {
  return {
    completados: entradas.length,
    tiempoMs: entradas.reduce((t, e) => t + (e.duracionMs ?? 0), 0),
  }
}

/** Entrenamientos por semana en el período: semanas = días del rango ÷ 7, hacia arriba, mínimo 1. */
export function promedioSemanal(completados: number, rango: Rango): number {
  const dias = Math.round((Date.parse(`${rango.hasta}T12:00:00Z`) - Date.parse(`${rango.desde}T12:00:00Z`)) / 86_400_000) + 1
  return completados / Math.max(1, Math.ceil(dias / 7))
}
