import { ChevronRight } from 'lucide-react'
import type { DiaEntrenamiento } from '@/domain/modelos'

/** «Fuerza» o «Movilidad» según la categoría del día; si no, su enfoque. */
export function tipoDeEntrenamiento(dia: Pick<DiaEntrenamiento, 'categoria' | 'enfoque'>): string | null {
  if (dia.categoria?.startsWith('fuerza')) return 'Fuerza'
  if (dia.categoria === 'movilidad') return 'Movilidad'
  return dia.enfoque || null
}

/** Una fila de acción a todo el ancho, entre líneas finas, con su flecha. */
export function FilaAccion({ texto, alTocar, className }: { texto: string; alTocar: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={alTocar}
      className={`flex min-h-[52px] w-full items-center justify-between gap-3 border-y border-linea text-left text-[16px] active:opacity-70 ${className ?? ''}`}
    >
      <span className="truncate">{texto}</span>
      <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
    </button>
  )
}

