import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Props {
  titulo: React.ReactNode
  /** Id del título, para nombrar el diálogo. */
  idTitulo: string
  alCerrar: () => void
  /** Algo a la izquierda del título (por ejemplo, una miniatura). */
  inicio?: React.ReactNode
  /**
   * Arriba, a todo el ancho (la foto del ejercicio): reemplaza el encabezado y
   * lleva adentro el título con `idTitulo`. «Cerrar» queda encima, arriba a la derecha.
   */
  portada?: React.ReactNode
  children: React.ReactNode
  className?: string
}

/**
 * Hoja que sube desde abajo, cómoda con una mano. Escape o tocar afuera la
 * cierran; mientras está abierta, la pantalla de atrás no scrollea.
 */
export function Hoja({ titulo, idTitulo, alCerrar, inicio, portada, children, className }: Props) {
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
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div aria-hidden className="absolute inset-0 bg-black/40" onClick={alCerrar} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className={cn(
          'animate-deslizar relative flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[22px] bg-superficie pb-[calc(env(safe-area-inset-bottom)+1rem)]',
          portada ? 'overflow-hidden' : 'px-4 pt-4',
          className,
        )}
      >
        {portada ? (
          <button
            ref={cerrar}
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar"
            className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full border border-white/50 bg-black/15 text-white backdrop-blur-sm active:scale-95"
          >
            <X className="size-5" strokeWidth={1.75} />
          </button>
        ) : (
          <div className="flex shrink-0 items-start gap-3">
            {inicio}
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
        )}
        {portada ? (
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4">
            {portada}
            {children}
          </div>
        ) : (
          <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
        )}
      </div>
    </div>
  )
}
