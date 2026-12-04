import type { Id } from './modelos'
import { duracionMs } from './progreso'
import { lunesDe } from './semana'
import type { SesionActiva } from './sesion-activa'
import { aFechaISO, sumarDias, type FechaISO } from '@/lib/fechas'

const completada = (s: SesionActiva) => s.estado === 'completada'
const esSuelto = (s: SesionActiva) => s.asignacionId.startsWith('suelto:')

export type ValorVezPasada = { carga: number | null; cantidad: number } | null

/**
 * Lo que hizo la última vez en ese ejercicio: cada serie completada de la
 * sesión terminada más nueva que lo tenga (por número de serie; null si esa
 * serie no la hizo). Sin registro, null: nunca se inventa.
 */
export function vezPasada(historial: readonly SesionActiva[], ejercicioId: Id): ValorVezPasada[] | null {
  const ultima = historial
    .filter((s) => completada(s) && s.ejercicios.some((e) => e.ejercicioId === ejercicioId && e.series.some((x) => x.estado === 'completada')))
    .sort((a, b) => (b.finalizadaEn ?? b.fecha).localeCompare(a.finalizadaEn ?? a.fecha))[0]
  if (!ultima) return null
  const e = ultima.ejercicios.find((x) => x.ejercicioId === ejercicioId)!
  return [...e.series].sort((a, b) => a.numero - b.numero).map((s) => (s.estado === 'completada' ? { carga: s.carga, cantidad: s.cantidad } : null))
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * El mes calendario de hoy: entrenamientos y minutos registrados, y si es el
 * mejor (más entrenamientos que cualquier mes anterior con registros).
 */
export function resumenDelMes(historial: readonly SesionActiva[], hoy: Date) {
  const clave = aFechaISO(hoy).slice(0, 7)
  const porMes = new Map<string, number>()
  let minutosMs = 0
  for (const s of historial.filter(completada)) {
    const m = s.fecha.slice(0, 7)
    porMes.set(m, (porMes.get(m) ?? 0) + 1)
    if (m === clave) minutosMs += duracionMs(s) ?? 0
  }
  const entrenamientos = porMes.get(clave) ?? 0
  const anteriores = [...porMes].filter(([m]) => m < clave).map(([, n]) => n)
  return {
    mes: MESES[hoy.getMonth()]!,
    entrenamientos,
    minutos: Math.round(minutosMs / 60000),
    mejorMes: anteriores.length > 0 && entrenamientos > Math.max(...anteriores),
  }
}

/** Lunes a domingo de esta semana: tilde si entrenó su rutina, «otra» si hizo un suelto. */
export function semanaDeLaRutina(historial: readonly SesionActiva[], hoy: Date) {
  const lunes = lunesDe(hoy)
  const hoyISO = aFechaISO(hoy)
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = aFechaISO(sumarDias(lunes, i))
    const del = historial.filter((s) => completada(s) && s.fecha === fecha)
    const marca: 'rutina' | 'otra' | null = del.some((s) => !esSuelto(s)) ? 'rutina' : del.length ? 'otra' : null
    return { fecha, marca, hoy: fecha === hoyISO }
  })
}

/** Entrenamientos de su rutina (sin sueltos) en las últimas semanas; la última es «Esta». */
export function porSemana(historial: readonly SesionActiva[], hoy: Date, semanas = 8) {
  const esta = lunesDe(hoy)
  return Array.from({ length: semanas }, (_, i) => {
    const lunes = sumarDias(esta, -7 * (semanas - 1 - i))
    const desde = aFechaISO(lunes)
    const hasta = aFechaISO(sumarDias(lunes, 6))
    const cantidad = historial.filter((s) => completada(s) && !esSuelto(s) && s.fecha >= desde && s.fecha <= hasta).length
    const ultimo = i === semanas - 1
    return { lunes: desde as FechaISO, etiqueta: ultimo ? 'Esta' : `${lunes.getDate()}/${lunes.getMonth() + 1}`, cantidad }
  })
}
