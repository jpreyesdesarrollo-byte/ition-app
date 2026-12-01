import type { Id } from '../modelos'
import { tiempoTotalMs, type EjecucionHibrida, type ItemPaso, type ResultadoItem } from './ejecucion'
import type { AsignacionHibrida } from './modelos'

/**
 * Resultados y seguimiento de las sesiones por bloques. Solo se muestra lo
 * que se registró: si falta un dato, no se infiere.
 */

export interface ResultadoPaso {
  item: ItemPaso
  resultado: ResultadoItem | null
}

export interface ResumenBloque {
  indice: number
  titulo: string
  tipo: string
  /** Rondas completas (circuitos, por tiempo) o logradas (AMRAP). */
  rondasCompletas: number | null
  rondasPlanificadas: number | null
  /** Tiempo registrado del bloque (suma de sus ítems con tiempo), en segundos. */
  segundos: number | null
  pasos: ResultadoPaso[]
}

export interface ParcialMovimiento {
  movimientoId: Id
  nombre: string
  veces: number
  metros: number | null
  repeticiones: number | null
  segundos: number | null
  cargaMaxKg: number | null
}

const suma = (valores: (number | null | undefined)[]): number | null => {
  const v = valores.filter((x): x is number => typeof x === 'number')
  return v.length ? v.reduce((a, b) => a + b, 0) : null
}

export function resumenPorBloque(e: EjecucionHibrida): ResumenBloque[] {
  return e.plan.bloques.map((b, indice) => {
    const items = e.items.filter((i) => i.bloqueIndice === indice)
    const pasos = items.filter((i): i is ItemPaso => i.tipo === 'paso').map((item) => ({ item, resultado: e.resultados[item.clave] ?? null }))
    const amrap = items.find((i) => i.tipo === 'amrap')
    let rondasCompletas: number | null = null
    let rondasPlanificadas: number | null = null
    if (amrap) rondasCompletas = e.resultados[amrap.clave]?.rondas ?? null
    else {
      const rondas = pasos[0]?.item.rondas
      if (rondas) {
        rondasPlanificadas = rondas
        rondasCompletas = 0
        for (let r = 1; r <= rondas; r++) {
          const deLaRonda = pasos.filter((p) => p.item.ronda === r)
          if (deLaRonda.length && deLaRonda.every((p) => p.resultado && !p.resultado.omitido)) rondasCompletas++
        }
      }
    }
    const conTiempo = items.filter((i) => i.tipo !== 'descanso').map((i) => e.resultados[i.clave]?.segundos)
    return { indice, titulo: b.titulo, tipo: b.tipo, rondasCompletas, rondasPlanificadas, segundos: suma(conTiempo), pasos }
  })
}

/** Parciales por movimiento (estación, carrera…), sumando todas sus pasadas. */
export function parcialesPorMovimiento(e: EjecucionHibrida): ParcialMovimiento[] {
  const mapa = new Map<Id, ParcialMovimiento>()
  for (const item of e.items) {
    if (item.tipo !== 'paso') continue
    const r = e.resultados[item.clave]
    if (!r || r.omitido) continue
    const p = mapa.get(item.movimientoId) ?? {
      movimientoId: item.movimientoId,
      nombre: item.nombre,
      veces: 0,
      metros: null,
      repeticiones: null,
      segundos: null,
      cargaMaxKg: null,
    }
    p.veces++
    p.metros = suma([p.metros, r.metros])
    p.repeticiones = suma([p.repeticiones, r.repeticiones])
    p.segundos = suma([p.segundos, r.segundos])
    if (typeof r.cargaKg === 'number') p.cargaMaxKg = Math.max(p.cargaMaxKg ?? 0, r.cargaKg)
    mapa.set(item.movimientoId, p)
  }
  return [...mapa.values()]
}

/** Tramos de carrera con tiempo registrado, en orden. */
export function tramosDeCarrera(e: EjecucionHibrida): { orden: number; metros: number | null; segundos: number }[] {
  const tramos: { orden: number; metros: number | null; segundos: number }[] = []
  for (const item of e.items) {
    if (item.tipo !== 'paso' || item.movimientoId !== 'hx-carrera') continue
    const r = e.resultados[item.clave]
    if (r && !r.omitido && typeof r.segundos === 'number') tramos.push({ orden: tramos.length + 1, metros: r.metros ?? null, segundos: r.segundos })
  }
  return tramos
}

export function resumenEjecucion(e: EjecucionHibrida, ahora: Date) {
  return {
    tiempoTotalMs: tiempoTotalMs(e, ahora),
    bloques: resumenPorBloque(e),
    parciales: parcialesPorMovimiento(e),
    tramos: tramosDeCarrera(e),
  }
}

/** Evolución de un movimiento entre sesiones: un punto por sesión con dato registrado. */
export function evolucionMovimiento(
  ejecuciones: readonly EjecucionHibrida[],
  movimientoId: Id,
  medida: 'segundos' | 'metros' | 'repeticiones' | 'cargaKg',
): { fecha: string; valor: number }[] {
  return ejecuciones
    .filter((e) => e.estado === 'completada')
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .flatMap((e) => {
      const p = parcialesPorMovimiento(e).find((x) => x.movimientoId === movimientoId)
      const valor = medida === 'cargaKg' ? p?.cargaMaxKg : p?.[medida]
      return typeof valor === 'number' ? [{ fecha: e.fecha, valor }] : []
    })
}

/** Cumplimiento: sesiones asignadas hasta hoy contra las completadas. */
export function cumplimiento(asignaciones: readonly AsignacionHibrida[], ejecuciones: readonly EjecucionHibrida[], hoy: string) {
  const vencidas = asignaciones.filter((a) => a.estado === 'programada' && a.fecha <= hoy)
  const hechas = vencidas.filter((a) => ejecuciones.some((e) => e.asignacionId === a.id && e.estado === 'completada'))
  return { asignadas: vencidas.length, completadas: hechas.length }
}
