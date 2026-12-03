import { cn } from '@/lib/cn'

interface Props<T extends string> {
  /** Id del título que nombra al grupo. */
  etiquetadoPor: string
  opciones: readonly { valor: T; etiqueta: string }[]
  valor: T
  alCambiar: (v: T) => void
}

/** Una opción elegida entre pocas (preferencias): texto con una raya abajo en la elegida, sin pastillas. */
export function Segmentado<T extends string>({ etiquetadoPor, opciones, valor, alCambiar }: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={etiquetadoPor}
      className="flex gap-6 border-b border-linea"
    >
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          onClick={() => alCambiar(o.valor)}
          className={cn(
            '-mb-px h-11 border-b-2 text-[15px] transition-colors duration-200',
            valor === o.valor ? 'border-marca-elegido font-semibold text-marca-elegido' : 'border-transparent font-medium text-tinta-tenue',
          )}
        >
          {o.etiqueta}
        </button>
      ))}
    </div>
  )
}
