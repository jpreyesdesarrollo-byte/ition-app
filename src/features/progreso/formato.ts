import type { UnidadProgreso } from '@/domain/progreso'
import { LOCALE } from '@/lib/idioma'

/*
 * Números de Progreso y del Resumen, en español (`LOCALE`). Las fechas
 * salen de `@/lib/fechas`. Los textos de las unidades son cortos para que
 * entren en tarjetas y ejes.
 */

const numero = (max = 1) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: max })

export function textoNumero(n: number, decimales = 1): string {
  return numero(decimales).format(n)
}

const SUFIJO: Record<UnidadProgreso, string> = { kg: 'kg', lb: 'lb', rep: 'rep', s: 's' }

/** «65 kg», «12 rep», «40 s». */
export function textoValor(n: number, unidad: UnidadProgreso): string {
  return `${textoNumero(n)} ${SUFIJO[unidad]}`
}

/** «+10 kg», «−2,5 kg». */
export function textoDiferencia(n: number, unidad: UnidadProgreso): string {
  const signo = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${signo}${textoValor(Math.abs(n), unidad)}`
}

/** «+12,5 %». */
export function textoPorcentaje(p: number, conSigno = true): string {
  const texto = new Intl.NumberFormat(LOCALE, {
    style: 'percent',
    maximumFractionDigits: 1,
    minimumFractionDigits: Math.abs(p) < 100 ? 1 : 0,
  }).format(Math.abs(p) / 100)
  if (!conSigno) return texto
  return `${p > 0 ? '+' : p < 0 ? '−' : ''}${texto}`
}

/** Porcentaje entero: «96 %». */
export function textoPorcentajeEntero(p: number): string {
  return new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 }).format(p / 100)
}

/** Volumen: «8.640 kg» (siempre en kg, sin abreviar a toneladas). */
export function textoVolumen(kg: number): string {
  return `${numero(0).format(kg)} kg`
}

/** Duración como reloj: «56:24», o «1:05:12» desde la hora. */
export function textoDuracion(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const dd = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dd(m)}:${dd(s)}` : `${dd(m)}:${dd(s)}`
}

/** «8–12», o «10» si es un solo valor. */
export function textoRango(r: { min: number; max: number }, decimales = 1): string {
  return r.min === r.max ? textoNumero(r.min, decimales) : `${textoNumero(r.min, decimales)}–${textoNumero(r.max, decimales)}`
}
