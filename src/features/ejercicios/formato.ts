import type { EjercicioAsignado } from '@/domain/modelos'
import { LOCALE } from '@/lib/idioma'

export function textoSeries(series: number): string {
  return series === 1 ? '1 serie' : `${series} series`
}

/**
 * Objetivo de cada serie: «8–12 repeticiones», «10 repeticiones», «40 s» si
 * es por tiempo, y «por lado» cuando corresponde.
 */
export function textoRepeticiones(
  e: Pick<EjercicioAsignado, 'repeticionesMin' | 'repeticionesMax' | 'medida' | 'duracionSegundos' | 'porLado'>,
): string {
  const lado = e.porLado ? ' por lado' : ''
  if (e.medida === 'tiempo') return `${e.duracionSegundos ?? e.repeticionesMax} s${lado}`
  const rango = e.repeticionesMin === e.repeticionesMax ? `${e.repeticionesMin}` : `${e.repeticionesMin}–${e.repeticionesMax}`
  return `${rango} ${e.repeticionesMax === 1 ? 'repetición' : 'repeticiones'}${lado}`
}

/** «90 s», «1 min» o «1 min 30 s». */
export function textoDescanso(segundos: number): string {
  if (segundos < 60) return `${segundos} s`
  const min = Math.floor(segundos / 60)
  const s = segundos % 60
  return s ? `${min} min ${s} s` : `${min} min`
}

/** La carga con su unidad, con números en español. */
export function textoCarga(e: Pick<EjercicioAsignado, 'cargaSugerida' | 'unidadCarga'>): string | null {
  if (e.cargaSugerida === null || !e.unidadCarga) return null
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(e.cargaSugerida)} ${e.unidadCarga}`
}
