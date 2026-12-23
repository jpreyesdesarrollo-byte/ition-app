import { ChevronRight } from 'lucide-react'
import { VIDRIO } from '@/features/imagenes/fondo-foto'
import { cn } from '@/lib/cn'
import type { EjercicioAsignado } from '@/domain/modelos'
import { textoRepeticiones, textoSeries } from './formato'
import { MiniaturaEjercicio } from './miniatura-ejercicio'

interface Props {
  ejercicios: EjercicioAsignado[]
  alElegir: (ejercicio: EjercicioAsignado) => void
  /** Sobre la foto (detalle V3): cada ejercicio en una fila de vidrio, el texto en blanco. */
  vidrio?: boolean
}

/** Ejercicios asignados por el entrenador, en filas compactas. No marca nada como hecho. */
export function ListaEjercicios({ ejercicios, alElegir, vidrio = false }: Props) {
  const ordenados = [...ejercicios].sort((a, b) => a.orden - b.orden)
  return (
    <ul aria-label="Ejercicios" className={vidrio ? 'space-y-2' : 'divide-y divide-linea'}>
      {ordenados.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => alElegir(e)}
            className={cn(
              'flex w-full items-center gap-3 text-left transition-opacity duration-200 active:opacity-70',
              vidrio ? cn('rounded-[18px] px-3 py-2.5', VIDRIO) : 'py-3',
            )}
          >
            <MiniaturaEjercicio claveFoto={e.ejercicio.claveFoto} nombre={e.ejercicio.nombre} className="size-12 shrink-0 rounded-[12px]" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[15px] leading-tight font-semibold tracking-[-0.01em]">{e.ejercicio.nombre}</span>
              <span className={cn('mt-1 block truncate text-[13px]', vidrio ? 'text-white/80' : 'text-tinta-suave')}>
                {textoSeries(e.series)} · {textoRepeticiones(e)}
              </span>
            </span>
            <ChevronRight aria-hidden className={cn('size-[18px] shrink-0', vidrio ? 'text-white/80' : 'text-tinta-suave')} strokeWidth={1.75} />
          </button>
        </li>
      ))}
    </ul>
  )
}
