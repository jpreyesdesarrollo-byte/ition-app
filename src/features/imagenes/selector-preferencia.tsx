import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { VarianteFoto } from './biblioteca'
import { usePreferenciaFotos } from './preferencia'

const OPCIONES: { valor: VarianteFoto; etiqueta: string }[] = [
  { valor: 'femenina', etiqueta: 'Femeninas' },
  { valor: 'masculina', etiqueta: 'Masculinas' },
  { valor: 'neutra', etiqueta: 'Neutras' },
]

/**
 * Elección de las fotos de entrenamiento. La elige la persona: la app no la deduce.
 * Va como lista, igual que el plan de arriba en el Perfil: la elegida con un tilde turquesa.
 */
export function SelectorPreferenciaFotos() {
  const [preferencia, cambiar] = usePreferenciaFotos()
  return (
    <section aria-labelledby="titulo-fotos">
      <h2 id="titulo-fotos" className="text-[13px] text-tinta-suave">
        Fotos de entrenamiento
      </h2>
      <div role="radiogroup" aria-labelledby="titulo-fotos" className="mt-1 border-t border-linea text-[15px]">
        {OPCIONES.map((o) => {
          const elegida = preferencia === o.valor
          return (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={elegida}
              onClick={() => cambiar(o.valor)}
              className="flex min-h-[52px] w-full items-center justify-between gap-4 border-b border-linea text-left active:opacity-70"
            >
              <span className={cn(elegida ? 'font-medium text-tinta' : 'text-tinta-suave')}>{o.etiqueta}</span>
              {elegida && <Check aria-hidden className="size-[18px] text-marca-elegido" strokeWidth={2} />}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-[13px] text-tinta-tenue">Las que ves en los ejercicios y las rutinas.</p>
    </section>
  )
}
