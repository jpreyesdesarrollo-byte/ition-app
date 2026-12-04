import type { Criterio, UnidadProgreso } from './progreso'
import { duracionMs, marcaDeSesion, totalesDeSesion } from './progreso'
import type { EjercicioSesion, SesionActiva } from './sesion-activa'

/*
 * Resumen de una sesión terminada. Todo sale de lo registrado: lo que no se
 * registró no aparece como hecho, y un récord se compara solo contra el
 * historial anterior del mismo ejercicio, con el mismo criterio y unidad.
 */

export type EstadoEjercicio = 'completo' | 'incompleto' | 'omitido'

export interface ResumenEjercicio {
  ejercicio: EjercicioSesion
  estado: EstadoEjercicio
  seriesHechas: number
  /** Repeticiones (o segundos) hechas: mínimo y máximo entre las series completadas. */
  cantidad: { min: number; max: number } | null
  /** Carga usada: mínimo y máximo. null si no lleva peso o no se cargó. */
  carga: { min: number; max: number } | null
}

export interface RecordPersonal {
  clave: string
  nombre: string
  claveFoto: string | null
  criterio: Criterio
  unidad: UnidadProgreso
  valor: number
  /** La mejor marca anterior, que este valor supera. */
  anterior: number
}

export interface ResumenSesion {
  /** true si se completaron todas las series de la rutina. */
  completa: boolean
  duracionMs: number | null
  series: { hechas: number; total: number }
  /** Peso × repeticiones; null si ninguna serie lo permite. */
  volumen: number | null
  repeticiones: number
  ejercicios: ResumenEjercicio[]
  records: RecordPersonal[]
}

const rango = (valores: number[]) => (valores.length ? { min: Math.min(...valores), max: Math.max(...valores) } : null)

export function resumenDeEjercicio(e: EjercicioSesion): ResumenEjercicio {
  const hechas = e.series.filter((s) => s.estado === 'completada')
  return {
    ejercicio: e,
    estado: hechas.length === 0 ? 'omitido' : hechas.length === e.series.length ? 'completo' : 'incompleto',
    seriesHechas: hechas.length,
    cantidad: rango(hechas.map((s) => s.cantidad)),
    carga: e.conPeso ? rango(hechas.map((s) => s.carga).filter((c): c is number => c !== null && c > 0)) : null,
  }
}

function criterioYUnidad(e: EjercicioSesion): {
  criterio: Criterio
  unidad: UnidadProgreso
} {
  if (e.conPeso && e.unidadCarga) return { criterio: 'carga_maxima', unidad: e.unidadCarga }
  if (e.medida === 'tiempo') return { criterio: 'segundos_maximos', unidad: 's' }
  return { criterio: 'repeticiones_maximas', unidad: 'rep' }
}

/** Sesiones completadas antes que `s` (por fecha y, el mismo día, por hora de fin). */
function anterioresA(s: SesionActiva, historial: readonly SesionActiva[]): SesionActiva[] {
  const fin = s.finalizadaEn ?? s.actualizadaEn
  return historial.filter(
    (x) =>
      x.id !== s.id &&
      x.estado === 'completada' &&
      (x.fecha < s.fecha || (x.fecha === s.fecha && (x.finalizadaEn ?? x.actualizadaEn) < fin)),
  )
}

/**
 * Récords reales: la marca de la sesión supera la mejor anterior del mismo
 * ejercicio con el mismo criterio y unidad. La primera vez que se hace un
 * ejercicio no es récord (no hay contra qué comparar). De mayor a menor mejora.
 */
export function recordsDeSesion(s: SesionActiva, historial: readonly SesionActiva[]): RecordPersonal[] {
  const anteriores = anterioresA(s, historial)
  const records: RecordPersonal[] = []
  for (const e of s.ejercicios) {
    const marca = marcaDeSesion(e)
    if (marca === null) continue
    const { criterio, unidad } = criterioYUnidad(e)
    let mejor: number | null = null
    for (const a of anteriores) {
      for (const x of a.ejercicios) {
        if (x.ejercicioId !== e.ejercicioId) continue
        const cu = criterioYUnidad(x)
        if (cu.criterio !== criterio || cu.unidad !== unidad) continue
        const m = marcaDeSesion(x)
        if (m !== null && (mejor === null || m > mejor)) mejor = m
      }
    }
    if (mejor !== null && marca > mejor) {
      records.push({
        clave: `${e.ejercicioId}|${criterio}|${unidad}`,
        nombre: e.nombre,
        claveFoto: e.claveFoto,
        criterio,
        unidad,
        valor: marca,
        anterior: mejor,
      })
    }
  }
  return records.sort((a, b) => b.valor / b.anterior - a.valor / a.anterior)
}

export interface ComparacionEjercicio {
  ejercicioId: string
  unidad: UnidadProgreso
  /** La marca de hoy menos la de la vez pasada (con el mismo criterio). */
  diferencia: number
  anterior: number
  actual: number
  fechaAnterior: string
}

/**
 * Cada ejercicio de la sesión frente a la última vez que se hizo (la sesión
 * completada más reciente anterior a esta que lo tiene, con el mismo criterio
 * y unidad). La primera vez no tiene con qué comparar y no aparece.
 */
export function contraLaVezPasada(s: SesionActiva, historial: readonly SesionActiva[]): Map<string, ComparacionEjercicio> {
  const anteriores = anterioresA(s, historial).sort((a, b) =>
    a.fecha === b.fecha ? (b.finalizadaEn ?? b.actualizadaEn).localeCompare(a.finalizadaEn ?? a.actualizadaEn) : b.fecha.localeCompare(a.fecha),
  )
  const resultado = new Map<string, ComparacionEjercicio>()
  for (const e of s.ejercicios) {
    const actual = marcaDeSesion(e)
    if (actual === null) continue
    const { criterio, unidad } = criterioYUnidad(e)
    for (const a of anteriores) {
      const x = a.ejercicios.find((y) => {
        if (y.ejercicioId !== e.ejercicioId) return false
        const cu = criterioYUnidad(y)
        return cu.criterio === criterio && cu.unidad === unidad && marcaDeSesion(y) !== null
      })
      if (!x) continue
      const anterior = marcaDeSesion(x)!
      resultado.set(e.ejercicioId, { ejercicioId: e.ejercicioId, unidad, diferencia: actual - anterior, anterior, actual, fechaAnterior: a.fecha })
      break
    }
  }
  return resultado
}

export function resumenDeSesion(s: SesionActiva, historial: readonly SesionActiva[]): ResumenSesion {
  const ejercicios = s.ejercicios.map(resumenDeEjercicio)
  const total = s.ejercicios.reduce((n, e) => n + e.series.length, 0)
  const t = totalesDeSesion(s)
  return {
    completa: total > 0 && t.series === total,
    duracionMs: duracionMs(s),
    series: { hechas: t.series, total },
    volumen: t.volumen,
    repeticiones: t.repeticiones,
    ejercicios,
    records: recordsDeSesion(s, historial),
  }
}
