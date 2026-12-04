import type { AsignacionRutina, DiaEntrenamiento } from '@/domain/modelos'
import { rachaSemanas } from '@/domain/progreso'
import { metaSemanal, queToca, seguimientoDe } from '@/domain/seguimiento'
import type { SesionActiva } from '@/domain/sesion-activa'
import { lunesDe } from '@/domain/semana'
import { programasEnCurso } from '@/domain/vigencia'
import { aFechaISO, sumarDias, type FechaISO } from '@/lib/fechas'

/**
 * Lo que va en la foto de Inicio (lienzo «Inicio 1 · todos los casos»): una sola
 * cosa. Orden si se juntan: en curso > ya entrenó > le toca > descanso. Sin
 * rutina y rutina terminada van aparte.
 */
export type HeroInicio =
  | { tipo: 'curso'; sesion: SesionActiva; ejercicio: number; total: number; nombreEjercicio: string; avance: number }
  | { tipo: 'hecho'; sesion: SesionActiva; minutos: number; hechos: number; total: number; proximo: Proximo | null }
  | { tipo: 'suelto'; sesion: SesionActiva; proximo: Proximo | null }
  | { tipo: 'toca'; asignacion: AsignacionRutina; dia: DiaEntrenamiento; numero: number; total: number; enOrden: boolean; propio: boolean }
  | { tipo: 'descanso'; proximo: Proximo | null }
  | { tipo: 'sin_rutina' }
  | { tipo: 'terminada'; asignacion: AsignacionRutina; entrenamientos: number }

export interface Proximo {
  asignacion: AsignacionRutina
  dia: DiaEntrenamiento
  /** Con días fijos, el día que toca; en orden, null. */
  fecha: FechaISO | null
}

const esSuelto = (s: SesionActiva) => s.asignacionId.startsWith('suelto:')

/** El plan que eligió el socio va siempre en orden: el día que sigue al último que hizo. */
const normalizada = (a: AsignacionRutina): AsignacionRutina => (a.origen === 'socio' ? { ...a, seguimiento: 'orden' } : a)

/** La rutina que manda en Inicio: la del profe (primero la que va en orden) o el plan propio. */
export function rutinaPrincipal(asignaciones: readonly AsignacionRutina[], hoyISO: FechaISO): AsignacionRutina | null {
  const enCurso = programasEnCurso(asignaciones, hoyISO).filter((a) => a.origen !== 'suelto').map(normalizada)
  const deProfe = enCurso.filter((a) => a.origen !== 'socio')
  return deProfe.find((a) => seguimientoDe(a) === 'orden') ?? deProfe[0] ?? enCurso.find((a) => a.origen === 'socio') ?? null
}

function proximoDe(a: AsignacionRutina | null, historial: readonly SesionActiva[], hoy: Date): Proximo | null {
  if (!a) return null
  const t = queToca(a, historial, hoy)
  const dia = a.plantilla.dias.find((d) => d.id === t.diaId)
  return dia ? { asignacion: a, dia, fecha: t.fecha } : null
}

export function heroDeInicio(p: {
  asignaciones: readonly AsignacionRutina[]
  /** Sesiones completadas (todas las fechas). */
  historial: readonly SesionActiva[]
  /** Sesiones de hoy, en curso o terminadas. */
  deHoy: readonly SesionActiva[]
  hoy: Date
}): HeroInicio {
  const hoyISO = aFechaISO(p.hoy)
  const vivas = p.deHoy.filter((s) => s.estado !== 'abandonada')
  const enCurso = vivas.filter((s) => s.estado === 'en_curso').sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0]
  if (enCurso) {
    const total = enCurso.ejercicios.length
    const i = Math.min(enCurso.ejercicioActual, Math.max(total - 1, 0))
    const hechos = enCurso.ejercicios.filter((e) => e.series.length > 0 && e.series.every((x) => x.estado === 'completada')).length
    return { tipo: 'curso', sesion: enCurso, ejercicio: i + 1, total, nombreEjercicio: enCurso.ejercicios[i]?.nombre ?? '', avance: total ? hechos / total : 0 }
  }

  const rutina = rutinaPrincipal(p.asignaciones, hoyISO)
  const hechasHoy = vivas.filter((s) => s.estado === 'completada').sort((a, b) => (b.finalizadaEn ?? '').localeCompare(a.finalizadaEn ?? ''))
  const deRutina = hechasHoy.find((s) => !esSuelto(s))
  // El próximo se calcula con lo de hoy incluido: si ya entrenó, es el que sigue.
  const conHoy = [...p.historial, ...hechasHoy.filter((s) => !p.historial.some((h) => h.id === s.id))]
  if (deRutina) {
    const ms = new Date(deRutina.finalizadaEn ?? deRutina.actualizadaEn).getTime() - new Date(deRutina.iniciadaEn).getTime() - deRutina.tiempoPausadoMs
    const hechos = deRutina.ejercicios.filter((e) => e.series.some((x) => x.estado === 'completada')).length
    return { tipo: 'hecho', sesion: deRutina, minutos: Math.max(1, Math.round(ms / 60000)), hechos, total: deRutina.ejercicios.length, proximo: proximoDe(rutina, conHoy, sumarDias(p.hoy, 1)) }
  }
  const suelto = hechasHoy.find(esSuelto)
  if (suelto) return { tipo: 'suelto', sesion: suelto, proximo: proximoDe(rutina, p.historial, p.hoy) }

  if (!rutina) {
    const terminada = p.asignaciones.filter((a) => a.origen !== 'suelto' && a.origen !== 'socio').sort((a, b) => (b.fechaFin ?? '').localeCompare(a.fechaFin ?? ''))[0]
    if (terminada) return { tipo: 'terminada', asignacion: terminada, entrenamientos: p.historial.filter((s) => s.asignacionId === terminada.id).length }
    return { tipo: 'sin_rutina' }
  }
  const t = queToca(rutina, p.historial, p.hoy)
  const dia = rutina.plantilla.dias.find((d) => d.id === t.diaId)
  const enOrden = seguimientoDe(rutina) === 'orden'
  if (dia && (enOrden || t.fecha === hoyISO)) {
    return { tipo: 'toca', asignacion: rutina, dia, numero: t.numero, total: t.total, enOrden, propio: rutina.origen === 'socio' }
  }
  return { tipo: 'descanso', proximo: dia ? { asignacion: rutina, dia, fecha: t.fecha } : null }
}

/** Las tres cifras de Inicio. null = sin dato («—»), nunca un número inventado. */
export function cifrasDeInicio(p: { asignaciones: readonly AsignacionRutina[]; historial: readonly SesionActiva[]; hoy: Date }) {
  const hoyISO = aFechaISO(p.hoy)
  const desde = aFechaISO(lunesDe(p.hoy))
  const rutina = rutinaPrincipal(p.asignaciones, hoyISO)
  const semana = p.historial.filter((s) => s.fecha >= desde && s.fecha <= hoyISO)
  const deRutina = rutina ? semana.filter((s) => s.asignacionId === rutina.id).length : null
  const conRutina = p.asignaciones.filter((a) => a.origen !== 'suelto')
  const racha = conRutina.length ? rachaSemanas(conRutina, p.historial, p.hoy) : 0
  return {
    estaSemana: rutina ? { hechos: deRutina ?? 0, meta: metaSemanal(rutina) } : { hechos: semana.length, meta: null },
    seguidas: racha > 0 ? racha : null,
  }
}

