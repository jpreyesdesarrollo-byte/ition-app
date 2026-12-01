import { aFechaISO, desdeFechaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import type { AsignacionRutina, DiaEntrenamiento } from './modelos'
import { idSesionProgramada, sesionesProgramadas } from './programa'
import type { SesionActiva } from './sesion-activa'
import { estadoDelPrograma, programaVigenteEn } from './vigencia'

/*
 * Agenda de Entrenamientos: qué toca de hoy en adelante, con el estado real
 * de cada sesión. Sale del plan de cada programa (`sesionesProgramadas`) y
 * de la regla de vigencia; no inventa fechas ni sesiones.
 */

export type EstadoAgendado =
  /** Hay una sesión empezada y sin terminar. */
  | 'en_curso'
  /** Ya se registró. */
  | 'completado'
  /** Es de hoy y todavía no se hizo. */
  | 'pendiente'
  /** Es de un día que todavía no llegó: se consulta, no se empieza. */
  | 'programado'

export interface EntrenamientoAgendado {
  /** La identidad de la sesión programada (programa y fecha). */
  id: string
  asignacion: AsignacionRutina
  dia: DiaEntrenamiento
  fecha: FechaISO
  estado: EstadoAgendado
  /** La sesión registrada que corresponde, si la hay. */
  sesion: SesionActiva | null
}

/** Cuántos días hacia adelante se buscan entrenamientos. */
export const DIAS_DE_AGENDA = 28
/** Cuántos días abarca la lista de próximos entrenamientos. */
export const DIAS_DE_PROXIMOS = 7

/**
 * Entrenamientos de hoy en adelante, de todos los programas vigentes, en
 * orden de fecha (y, el mismo día, en el orden de los programas).
 */
export function agendaDeEntrenamientos(
  asignaciones: readonly AsignacionRutina[],
  sesiones: readonly SesionActiva[],
  hoy: Date,
  dias = DIAS_DE_AGENDA,
): EntrenamientoAgendado[] {
  const hoyISO = aFechaISO(hoy)
  const hasta = aFechaISO(sumarDias(desdeFechaISO(hoyISO), dias - 1))
  const agenda: (EntrenamientoAgendado & { orden: number })[] = []

  asignaciones.forEach((a, orden) => {
    for (const p of sesionesProgramadas(a, hoyISO, hasta)) {
      if (!programaVigenteEn(a, p.fecha, hoyISO)) continue
      const dia = a.plantilla.dias.find((d) => d.id === p.diaId)
      if (!dia) continue
      const propias = sesiones.filter((s) => s.asignacionId === a.id && s.diaId === dia.id && s.fecha === p.fecha)
      const completada = propias.find((s) => s.estado === 'completada')
      const enCurso = propias.find((s) => s.estado === 'en_curso')
      const estado: EstadoAgendado = completada ? 'completado' : enCurso ? 'en_curso' : p.fecha === hoyISO ? 'pendiente' : 'programado'
      agenda.push({ id: p.id, asignacion: a, dia, fecha: p.fecha, estado, sesion: completada ?? enCurso ?? null, orden })
    }
  })

  return agenda.sort((x, y) => x.fecha.localeCompare(y.fecha) || x.orden - y.orden).map(({ orden: _orden, ...e }) => e)
}

/**
 * El entrenamiento que se destaca arriba:
 * 1. una sesión en curso (aunque sea de un día anterior), para continuarla;
 * 2. el pendiente de hoy;
 * 3. el próximo programado.
 * Una sesión ya completada nunca se destaca.
 */
export function entrenamientoDestacado(
  agenda: readonly EntrenamientoAgendado[],
  asignaciones: readonly AsignacionRutina[],
  sesiones: readonly SesionActiva[],
  hoy: Date,
): EntrenamientoAgendado | null {
  const hoyISO = aFechaISO(hoy)
  const enCurso = sesiones
    .filter((s) => s.estado === 'en_curso' && s.fecha <= hoyISO)
    .sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))
  for (const s of enCurso) {
    const enAgenda = agenda.find((e) => e.sesion?.id === s.id)
    if (enAgenda) return enAgenda
    const a = asignaciones.find((x) => x.id === s.asignacionId)
    const dia = a?.plantilla.dias.find((d) => d.id === s.diaId)
    if (a && dia) return { id: idSesionProgramada(a.id, s.fecha), asignacion: a, dia, fecha: s.fecha, estado: 'en_curso', sesion: s }
  }
  return agenda.find((e) => e.estado === 'pendiente') ?? agenda.find((e) => e.estado === 'programado') ?? null
}

/** Los próximos días de la agenda, sin repetir el entrenamiento destacado. */
export function proximosEntrenamientos(
  agenda: readonly EntrenamientoAgendado[],
  destacado: EntrenamientoAgendado | null,
  hoy: Date,
  dias = DIAS_DE_PROXIMOS,
): EntrenamientoAgendado[] {
  const hasta = aFechaISO(sumarDias(hoy, dias - 1))
  return agenda.filter((e) => e.id !== destacado?.id && e.fecha <= hasta)
}

export type SituacionEntrenamientos =
  /** Hay algo para destacar. */
  | 'con_entrenamientos'
  /** No tiene ningún programa asignado. */
  | 'sin_programa'
  /** Sus programas en curso están pausados. */
  | 'pausado'
  /** Todos sus programas terminaron. */
  | 'finalizado'
  /** Tiene programas, pero no hay entrenamientos en los próximos días. */
  | 'sin_proximos'

/** Por qué no hay nada para destacar (o que sí lo hay), según la regla de vigencia. */
export function situacionDeEntrenamientos(
  asignaciones: readonly AsignacionRutina[],
  destacado: EntrenamientoAgendado | null,
  hoy: Date,
): SituacionEntrenamientos {
  if (destacado) return 'con_entrenamientos'
  if (asignaciones.length === 0) return 'sin_programa'
  const estados = asignaciones.map((a) => estadoDelPrograma(a, aFechaISO(hoy)))
  if (estados.every((e) => e === 'finalizado')) return 'finalizado'
  if (estados.every((e) => e === 'finalizado' || e === 'pausado')) return 'pausado'
  return 'sin_proximos'
}
