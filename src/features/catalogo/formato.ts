import type { EjercicioAsignado } from '@/domain/modelos'

/** «3 × 10-12», «4 × 30 s», «3 × 10 por lado». */
export function formatoSerie(e: EjercicioAsignado): string {
  const cantidad =
    e.medida === 'tiempo' && e.duracionSegundos
      ? e.duracionSegundos % 60 === 0 && e.duracionSegundos >= 60
        ? `${e.duracionSegundos / 60} min`
        : `${e.duracionSegundos} s`
      : e.repeticionesMin === e.repeticionesMax
        ? String(e.repeticionesMin)
        : `${e.repeticionesMin}-${e.repeticionesMax}`
  return `${e.series} × ${cantidad}${e.porLado ? ' por lado' : ''}`
}
