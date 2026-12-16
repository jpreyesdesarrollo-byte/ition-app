import { MARCA } from '@/core/theme/marca'
import type { ResumenSesion } from '@/domain/resumen'

/** Duración para leer, no de reloj: «52 min» o «1 h 05 min». */
function minutos(ms: number): string {
  const total = Math.max(1, Math.round(ms / 60_000))
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`
}

/** Lo que va al compartir el resumen: solo lo que quedó registrado. */
export function textoParaCompartir(rutina: string, r: ResumenSesion): string {
  const partes: string[] = []
  if (r.duracionMs !== null) partes.push(minutos(r.duracionMs))
  if (r.series.hechas > 0) partes.push(`${r.series.hechas} ${r.series.hechas === 1 ? 'serie' : 'series'}`)
  if (r.records.length > 0) partes.push(`${r.records.length} ${r.records.length === 1 ? 'récord' : 'récords'}`)
  const verbo = r.completa ? 'Terminé' : 'Entrené'
  return `${verbo} ${rutina} en ${MARCA.nombre}${partes.length ? `: ${partes.join(' · ')}` : ''}.`
}
