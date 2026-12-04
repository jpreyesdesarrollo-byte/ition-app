import { aFechaISO, desdeFechaISO, diaSemanaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import type { AsignacionRutina, DiaEntrenamiento, DiaSemana, Id } from './modelos'
import { constancia } from './progreso'
import { lunesDe } from './semana'
import { seguimientoDe } from './seguimiento'
import type { SesionActiva } from './sesion-activa'
import { dentroDelPrograma, estadoDelPrograma, programaVigenteEn, type EstadoPrograma } from './vigencia'

/*
 * Mi programa: la planificación que asignó el entrenador, semana a semana,
 * con el estado real de cada sesión. Nada se da por hecho por haber pasado
 * su fecha: una sesión está completada solo si se registró.
 */

/** Una sesión programada: una rutina en una fecha. La identidad es la asignación y la fecha. */

export interface SesionProgramada {
  id: string
  asignacionId: Id
  diaId: Id
  fecha: FechaISO
}

export const idSesionProgramada = (asignacionId: Id, fecha: FechaISO) => `${asignacionId}|${fecha}`

function citaEn(a: AsignacionRutina, fecha: Date): DiaEntrenamiento | null {
  if (seguimientoDe(a) === 'orden') return null
  const diaSemana = diaSemanaISO(fecha) as DiaSemana
  const cita = a.calendario.find((c) => c.diaSemana === diaSemana)
  return (cita && a.plantilla.dias.find((d) => d.id === cita.diaId)) ?? null
}

/** Sesiones del plan entre dos fechas (inclusive), dentro de su período: lo que indicó el entrenador. */
export function sesionesProgramadas(a: AsignacionRutina, desde: FechaISO, hasta: FechaISO): SesionProgramada[] {
  const r: SesionProgramada[] = []
  for (let f = desdeFechaISO(desde); aFechaISO(f) <= hasta; f = sumarDias(f, 1)) {
    const iso = aFechaISO(f)
    if (!dentroDelPrograma(a, iso)) continue
    const dia = citaEn(a, f)
    if (dia) r.push({ id: idSesionProgramada(a.id, iso), asignacionId: a.id, diaId: dia.id, fecha: iso })
  }
  return r
}

// ── Semanas ────────────────────────────────────────────────────────────────

/** Cuántas semanas futuras se pueden mirar en un programa sin fecha de fin. */
export const SEMANAS_ADELANTE_SIN_FIN = 4

export interface LimitesPrograma {
  /** Lunes de la primera semana. */
  primera: FechaISO
  /** Lunes de la última semana que se puede consultar. */
  ultima: FechaISO
  /** Semanas que dura el programa; null si no tiene fecha de fin. */
  total: number | null
  /** Lunes de la semana que se muestra al entrar. */
  inicial: FechaISO
  /** Estado del programa hoy (la regla de `vigencia.ts`). */
  etapa: EstadoPrograma
}

const semanasEntre = (lunesA: Date, lunesB: Date) => Math.round((lunesB.getTime() - lunesA.getTime()) / (7 * 86_400_000))

export function limitesDelPrograma(a: AsignacionRutina, hoy: Date): LimitesPrograma {
  const primera = lunesDe(desdeFechaISO(a.fechaInicio))
  const hoyISO = aFechaISO(hoy)
  const etapa = estadoDelPrograma(a, hoyISO)
  let ultima =
    a.fechaFin !== null
      ? lunesDe(desdeFechaISO(a.fechaFin))
      : sumarDias(lunesDe(hoy > primera ? hoy : primera), 7 * SEMANAS_ADELANTE_SIN_FIN)
  // Terminado antes de su fecha de fin: no se navega más allá de esta semana.
  if (etapa === 'finalizado' && ultima > lunesDe(hoy)) ultima = lunesDe(hoy) < primera ? primera : lunesDe(hoy)
  const inicial = etapa === 'pendiente' ? primera : etapa === 'finalizado' ? ultima : lunesDe(hoy)
  return {
    primera: aFechaISO(primera),
    ultima: aFechaISO(ultima),
    total: a.fechaFin !== null ? semanasEntre(primera, ultima) + 1 : null,
    inicial: aFechaISO(inicial),
    etapa,
  }
}

/** Número de semana del programa (1 = la del inicio). */
export function numeroDeSemana(a: AsignacionRutina, lunes: FechaISO): number {
  return semanasEntre(lunesDe(desdeFechaISO(a.fechaInicio)), desdeFechaISO(lunes)) + 1
}

// ── Días de una semana ─────────────────────────────────────────────────────

export type EstadoDiaPrograma =
  /** Se registró la sesión ese día. */
  | 'completado'
  /** Hay una sesión empezada y sin terminar. */
  | 'en_curso'
  /** Programada, de hoy en adelante. */
  | 'pendiente'
  /** Programada, pasó y no se registró. */
  | 'omitido'
  /** Pasó sin registrarse ese día, pero la misma rutina se hizo otro día de esa semana. */
  | 'reprogramado'
  /** Sin entrenamiento programado. */
  | 'descanso'
  /** Ese día toca una rutina de otro programa del alumno. */
  | 'otro_programa'
  /** Antes del inicio o después del fin del programa. */
  | 'fuera'

export interface DiaDelPrograma {
  fecha: FechaISO
  estado: EstadoDiaPrograma
  programada: SesionProgramada | null
  /** La rutina del día (de este programa u, otro_programa, del otro). */
  dia: DiaEntrenamiento | null
  /** La sesión registrada que corresponde (completada, en curso o hecha otro día). */
  sesion: SesionActiva | null
  /** Para otro_programa: la asignación a la que pertenece. */
  otraAsignacion: AsignacionRutina | null
}

/**
 * Los siete días de la semana que empieza en `lunes`. `sesiones` son las del
 * alumno (completadas y en curso); `todas` sus asignaciones, para no mostrar
 * como descanso un día en que otro programa sí tiene entrenamiento.
 */
export function semanaDelPrograma(
  a: AsignacionRutina,
  todas: readonly AsignacionRutina[],
  sesiones: readonly SesionActiva[],
  lunes: FechaISO,
  hoy: Date,
): DiaDelPrograma[] {
  const hoyISO = aFechaISO(hoy)
  const domingo = aFechaISO(sumarDias(desdeFechaISO(lunes), 6))
  const delPrograma = sesiones.filter((s) => s.asignacionId === a.id && s.fecha >= lunes && s.fecha <= domingo)
  // Lo que toca según la regla de vigencia: desde hoy, un programa pausado o finalizado no programa nada.
  const programadas = sesionesProgramadas(a, lunes, domingo).filter((p) => programaVigenteEn(a, p.fecha, hoyISO))
  const fechasProgramadasDe = (diaId: Id) => new Set(programadas.filter((p) => p.diaId === diaId).map((p) => p.fecha))
  const usadas = new Set<Id>()

  const dias: DiaDelPrograma[] = []
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(desdeFechaISO(lunes), i)
    const fecha = aFechaISO(f)
    const base = { fecha, programada: null, dia: null, sesion: null, otraAsignacion: null }
    const programada = programadas.find((p) => p.fecha === fecha) ?? null

    if (!programada) {
      const otra = todas.find((x) => x.id !== a.id && programaVigenteEn(x, fecha, hoyISO) && citaEn(x, f))
      if (otra) dias.push({ ...base, estado: 'otro_programa', dia: citaEn(otra, f), otraAsignacion: otra })
      // Fuera de su período, o un día con rutina en que el programa ya no está vigente (pausado o terminado).
      else if (!dentroDelPrograma(a, fecha) || citaEn(a, f)) dias.push({ ...base, estado: 'fuera' })
      else dias.push({ ...base, estado: 'descanso' })
      continue
    }

    const dia = a.plantilla.dias.find((d) => d.id === programada.diaId) ?? null
    const ese = delPrograma.filter((s) => s.fecha === fecha && s.diaId === programada.diaId)
    const completada = ese.find((s) => s.estado === 'completada')
    const enCurso = ese.find((s) => s.estado === 'en_curso')
    if (completada) {
      usadas.add(completada.id)
      dias.push({ ...base, programada, dia, estado: 'completado', sesion: completada })
    } else if (enCurso) {
      dias.push({ ...base, programada, dia, estado: 'en_curso', sesion: enCurso })
    } else if (fecha < hoyISO) {
      dias.push({ ...base, programada, dia, estado: 'omitido' })
    } else {
      dias.push({ ...base, programada, dia, estado: 'pendiente' })
    }
  }

  // Omitidos que se hicieron otro día de la semana (un día que no tenía esa rutina programada).
  for (const d of dias) {
    if (d.estado !== 'omitido' || !d.programada) continue
    const fechas = fechasProgramadasDe(d.programada.diaId)
    const otra = delPrograma.find(
      (s) => s.estado === 'completada' && s.diaId === d.programada!.diaId && !fechas.has(s.fecha) && !usadas.has(s.id),
    )
    if (otra) {
      usadas.add(otra.id)
      d.estado = 'reprogramado'
      d.sesion = otra
    }
  }
  return dias
}

// ── Avance ─────────────────────────────────────────────────────────────────

export interface AvancePrograma {
  /** Sesiones programadas hasta hoy (las de hoy, solo si ya se hicieron). */
  programadasHastaHoy: number
  /** Programadas que se cumplieron (las hechas otro día de la misma semana cuentan). */
  cumplidas: number
  /** Sesiones de todo el programa; null si no tiene fecha de fin. */
  total: number | null
  /**
   * Fracción de la barra, de 0 a 1: con fin, cumplidas sobre el total del
   * programa; sin fin, cumplidas sobre lo programado hasta hoy. null si no
   * hay nada contra qué medir.
   */
  fraccion: number | null
}

/**
 * El avance sale de las sesiones completadas frente a las programadas; no de
 * las semanas que pasaron.
 */
export function avanceDelPrograma(a: AsignacionRutina, sesiones: readonly SesionActiva[], hoy: Date): AvancePrograma {
  const hoyISO = aFechaISO(hoy)
  const total = a.fechaFin !== null ? sesionesProgramadas(a, a.fechaInicio, a.fechaFin).length : null
  const hasta = a.fechaFin !== null && a.fechaFin < hoyISO ? a.fechaFin : hoyISO
  if (hasta < a.fechaInicio) return { programadasHastaHoy: 0, cumplidas: 0, total, fraccion: total ? 0 : null }
  // Misma regla de vigencia que Progreso: los días pasados cuentan por el período del programa.
  const c = constancia(
    [a],
    sesiones.filter((s) => s.asignacionId === a.id),
    { desde: a.fechaInicio, hasta },
    hoy,
  )
  const base = total ?? c.programadas
  return { programadasHastaHoy: c.programadas, cumplidas: c.cumplidas, total, fraccion: base > 0 ? Math.min(1, c.cumplidas / base) : null }
}

/** Qué día de la semana toca cada rutina: «Lun · Piernas». */
export function distribucionSemanal(a: AsignacionRutina): { diaSemana: DiaSemana; dia: DiaEntrenamiento }[] {
  return a.calendario
    .map((c) => ({ diaSemana: c.diaSemana, dia: a.plantilla.dias.find((d) => d.id === c.diaId) }))
    .filter((x): x is { diaSemana: DiaSemana; dia: DiaEntrenamiento } => !!x.dia)
    .sort((x, y) => x.diaSemana - y.diaSemana)
}
