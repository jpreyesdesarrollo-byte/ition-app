import * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { AvisoSinConexion } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'

/** Pantalla de un paso (elegir plan, sueltos): volver arriba, fondo blanco, sin barra inferior. */
export function PantallaSimple({ volverA, children }: { volverA: string; children: React.ReactNode }) {
  const enLinea = useEnLinea()
  const { pathname, key } = useLocation()
  const navegar = useNavigate()
  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        {!enLinea && <AvisoSinConexion />}
        <button
          type="button"
          onClick={() => (key !== 'default' ? navegar(-1) : navegar(volverA))}
          aria-label="Volver"
          className="-ml-2 flex size-11 items-center justify-center rounded-full text-tinta transition-transform active:scale-95"
        >
          <ChevronLeft className="size-6" strokeWidth={2} />
        </button>
        <LimiteErrores clave={pathname}>{children}</LimiteErrores>
      </div>
    </div>
  )
}

/** Una fila tocable con línea fina abajo: título, bajada y un dato a la derecha. */
/** Las bajadas van en una línea (el detalle muestra el texto completo). */
export function FilaOpcion({ titulo, bajada, detalle, dato }: { titulo: React.ReactNode; bajada?: React.ReactNode; detalle?: React.ReactNode; dato?: React.ReactNode }) {
  return (
    <span className="flex min-h-[64px] items-center gap-4 border-b border-linea py-3.5">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-medium">{titulo}</span>
        {bajada && <span className="mt-0.5 block truncate text-[14px] text-tinta-suave">{bajada}</span>}
        {detalle && <span className="mt-0.5 block truncate text-[14px]">{detalle}</span>}
      </span>
      {dato && <span className="shrink-0 text-[14px] whitespace-nowrap text-tinta-suave">{dato}</span>}
    </span>
  )
}
