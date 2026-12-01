import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Props {
  titulo: React.ReactNode
  idTitulo: string
  alCerrar: () => void
  children: React.ReactNode
  /** Pie fijo (acciones). */
  pie?: React.ReactNode
  ancho?: 'normal' | 'amplio'
  className?: string
}

/**
 * Diálogo centrado para el escritorio (en el celular ocupa el ancho y sube
 * desde abajo). Escape o tocar afuera lo cierran; la pantalla de atrás no
 * scrollea mientras está abierto.
 */
export function Dialogo({ titulo, idTitulo, alCerrar, children, pie, ancho = 'normal', className }: Props) {
  const cerrar = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    cerrar.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && alCerrar()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', alTeclear)
    return () => {
      window.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = overflow
    }
  }, [alCerrar])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden className="absolute inset-0 bg-black/40" onClick={alCerrar} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={cn(
          'animate-deslizar relative flex max-h-[90dvh] w-full flex-col rounded-t-[22px] bg-superficie sm:rounded-[20px]',
          ancho === 'amplio' ? 'sm:max-w-[760px]' : 'sm:max-w-[520px]',
          className,
        )}
      >
        <div className="flex shrink-0 items-start gap-3 px-5 pt-5">
          <h2 id={idTitulo} className="min-w-0 flex-1 pt-1 text-[19px] leading-tight font-semibold tracking-[-0.01em]">
            {titulo}
          </h2>
          <button
            ref={cerrar}
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-tinta-suave hover:bg-superficie-hundida"
          >
            <X className="size-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-5">{children}</div>
        {pie && <div className="shrink-0 border-t border-linea px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:pb-4">{pie}</div>}
      </div>
    </div>
  )
}
