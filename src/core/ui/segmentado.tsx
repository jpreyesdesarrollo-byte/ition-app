import { cn } from '@/lib/cn'

interface Props<T extends string> {
  /** Id del título que nombra al grupo. */
  etiquetadoPor: string
  opciones: readonly { valor: T; etiqueta: string }[]
  valor: T
  alCambiar: (v: T) => void
}

/** Control segmentado: una opción elegida entre pocas (preferencias). */
export function Segmentado<T extends string>({ etiquetadoPor, opciones, valor, alCambiar }: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={etiquetadoPor}
      className="grid gap-1 rounded-boton bg-superficie-hundida p-1"
      style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}
    >
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          onClick={() => alCambiar(o.valor)}
          className={cn(
            'h-10 rounded-boton text-[14px] transition-colors duration-200',
            valor === o.valor ? 'bg-tinta font-semibold text-tinta-invertida' : 'text-tinta',
          )}
        >
          {o.etiqueta}
        </button>
      ))}
    </div>
  )
}
