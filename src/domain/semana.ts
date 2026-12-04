import { aFechaISO, diaSemanaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import type { AsignacionRutina, DiaEntrenamiento, DiaSemana, Id } from './modelos'
import { seguimientoDe } from './seguimiento'
import { programaVigenteEn } from './vigencia'

export type EstadoDia = 'completado' | 'en_curso' | 'programado' | 'no_realizado' | 'descanso'

export interface DiaDeSemana {
  fecha: FechaISO
  diaSemana: DiaSemana
  esHoy: boolean
  estado: EstadoDia
  /** Lo que toca ese día, si toca algo. */
  entrenamiento: { asignacionId: Id; rutina: string; foto: string | null; dia: DiaEntrenamiento } | null
}

/** Lunes de la semana de `fecha` (semana ISO: de lunes a domingo). */
export function lunesDe(fecha: Date): Date {
  const l = sumarDias(fecha, 1 - diaSemanaISO(fecha))
  l.setHours(0, 0, 0, 0)
  return l
}

/**
 * Arma la semana de lunes a domingo para un cliente.
 * - completado: hubo una sesión completada ese día.
 * - en_curso: hay una sesión empezada y sin terminar ese día.
 * - programado: toca entrenar y el día es hoy o futuro.
 * - no_realizado: tocaba entrenar, ya pasó y no hay sesión completada.
 * - descanso: no hay nada asignado.
 */
export function construirSemana(
  hoy: Date,
  asignaciones: AsignacionRutina[],
  fechasCompletadas: ReadonlySet<FechaISO>,
  fechasEnCurso: ReadonlySet<FechaISO> = new Set(),
): DiaDeSemana[] {
  const lunes = lunesDe(hoy)
  const hoyISO = aFechaISO(hoy)

  return Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i)
    const iso = aFechaISO(fecha)
    const diaSemana = (i + 1) as DiaSemana

    let entrenamiento: DiaDeSemana['entrenamiento'] = null
    for (const a of asignaciones) {
      // En orden no hay días de la semana: no se programa ni se marca «no realizado».
      if (seguimientoDe(a) === 'orden' || !programaVigenteEn(a, iso, hoyISO)) continue
      const cita = a.calendario.find((c) => c.diaSemana === diaSemana)
      const dia = cita && a.plantilla.dias.find((d) => d.id === cita.diaId)
      if (dia) {
        entrenamiento = { asignacionId: a.id, rutina: a.plantilla.nombre, foto: a.plantilla.foto, dia }
        break
      }
    }

    const estado: EstadoDia =
      !entrenamiento && !fechasCompletadas.has(iso) && !fechasEnCurso.has(iso)
        ? 'descanso'
        : estadoDeSesion(iso, hoyISO, fechasCompletadas, fechasEnCurso)

    return { fecha: iso, diaSemana, esHoy: iso === hoyISO, estado, entrenamiento }
  })
}

export type EstadoSesionDelDia = Exclude<EstadoDia, 'descanso'>

/**
 * Estado de la sesión de un entrenamiento en una fecha. Es de esa sesión,
 * no de la rutina: completar el lunes no deja la rutina completada para
 * las próximas veces.
 */
export function estadoDeSesion(
  fecha: FechaISO,
  hoyISO: FechaISO,
  fechasCompletadas: ReadonlySet<FechaISO>,
  fechasEnCurso: ReadonlySet<FechaISO>,
): EstadoSesionDelDia {
  if (fechasCompletadas.has(fecha)) return 'completado'
  if (fechasEnCurso.has(fecha)) return 'en_curso'
  return fecha < hoyISO ? 'no_realizado' : 'programado'
}
