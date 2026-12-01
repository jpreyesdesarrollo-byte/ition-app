import type { Bloque, Nivel, ObjetivoPaso, PasoBloque } from '@/domain/hibrido/modelos'
import { LOCALE } from '@/lib/idioma'

/** Textos del entrenamiento por bloques: unidades siempre explícitas. */

const numero = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 })

export function n(v: number): string {
  return numero.format(v)
}

/** 480 → «8 min»; 90 → «90 s»; 75 → «1:15 min». */
export function duracionCorta(segundos: number): string {
  if (segundos < 120 && segundos % 60 !== 0) return `${segundos} s`
  if (segundos % 60 === 0) return `${segundos / 60} min`
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')} min`
}

/** Reloj: «4:05» o «1:02:05». */
export function reloj(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

/** Para mostrar un tiempo registrado (en segundos). */
export function tiempo(segundos: number): string {
  return reloj(segundos * 1000)
}

/** Objetivo de un paso en una línea: «500 m», «20 reps · 6 kg», «3 × 12 · 20 kg». */
export function textoObjetivo(o: ObjetivoPaso, opciones: { conSeries?: boolean } = {}): string {
  const partes: string[] = []
  const series = opciones.conSeries !== false && o.series && o.series > 0 ? o.series : null
  if (series && (o.repeticiones || o.segundos)) partes.push(`${series} × ${o.repeticiones ? n(o.repeticiones) : duracionCorta(o.segundos!)}`)
  else {
    if (o.metros) partes.push(`${n(o.metros)} m`)
    if (o.repeticiones) partes.push(`${n(o.repeticiones)} reps`)
    if (o.segundos) partes.push(duracionCorta(o.segundos))
  }
  if (o.cargaKg) partes.push(`${n(o.cargaKg)} kg`)
  if (o.ritmo) partes.push(o.ritmo)
  return partes.join(' · ')
}

export function textoPaso(p: PasoBloque): string {
  const objetivo = textoObjetivo(p.objetivo)
  const lado = p.lado === 'cada_lado' ? ' por lado' : ''
  return objetivo ? `${p.nombre} · ${objetivo}${lado}` : p.nombre
}

/** Línea secundaria del bloque para el alumno, si el entrenador no escribió una. */
export function subtituloBloque(b: Bloque): string {
  if (b.descripcion?.trim()) return b.descripcion.trim()
  switch (b.tipo) {
    case 'circuit':
    case 'for_time':
      return b.rondas && b.rondas > 1 ? `${b.rondas} rondas` : b.tipo === 'for_time' ? 'Por tiempo' : '1 ronda'
    case 'intervals': {
      const iv = b.intervalo
      if (!iv) return 'Intervalos'
      const esfuerzo = iv.porDistanciaMetros ? `${n(iv.porDistanciaMetros)} m` : duracionCorta(iv.trabajoSegundos)
      return `${iv.repeticiones} × ${esfuerzo} · ${duracionCorta(iv.recuperacionSegundos)} de pausa`
    }
    case 'amrap':
      return b.duracionMinutos ? `Rondas en ${b.duracionMinutos} min` : 'AMRAP'
    default:
      return b.pasos.map(textoPaso).join(' + ')
  }
}

export const ETIQUETA_NIVEL: Record<Nivel, string> = { inicial: 'Inicial', intermedio: 'Intermedio', avanzado: 'Avanzado' }
