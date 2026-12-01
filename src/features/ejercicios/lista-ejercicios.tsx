import { ChevronRight } from 'lucide-react'
import type { EjercicioAsignado } from '@/domain/modelos'
import { textoRepeticiones, textoSeries } from './formato'
import { MiniaturaEjercicio } from './miniatura-ejercicio'

interface Props {
  ejercicios: EjercicioAsignado[]
  alElegir: (ejercicio: EjercicioAsignado) => void
}

/** Ejercicios asignados por el entrenador, en filas compactas. No marca nada como hecho. */
export function ListaEjercicios({ ejercicios, alElegir }: Props) {
  const ordenados = [...ejercicios].sort((a, b) => a.orden - b.orden)
  return (
    <ul aria-label="Ejercicios" className="space-y-2">
      {ordenados.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => alElegir(e)}
            className="flex w-full items-center gap-3 rounded-[14px] border border-linea bg-superficie p-1.5 pr-3 text-left transition-colors duration-200 active:bg-superficie-hundida"
          >
            <MiniaturaEjercicio claveFoto={e.ejercicio.claveFoto} nombre={e.ejercicio.nombre} className="h-[52px] w-[84px] shrink-0 rounded-[10px]" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[15px] leading-tight font-semibold tracking-[-0.01em]">{e.ejercicio.nombre}</span>
              <span className="mt-1 block truncate text-[13px] text-tinta-suave">
                {textoSeries(e.series)} · {textoRepeticiones(e)}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-[18px] shrink-0 text-tinta-suave" strokeWidth={1.75} />
          </button>
        </li>
      ))}
    </ul>
  )
}
