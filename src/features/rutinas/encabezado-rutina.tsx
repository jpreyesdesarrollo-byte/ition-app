import type * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { VIDRIO } from '@/features/imagenes/fondo-foto'
import { cn } from '@/lib/cn'

interface Props {
  nombre: string
  /** «Día 2 de 3», «Del club»… arriba a la derecha, en una pastilla de vidrio. */
  antetitulo: string
  /** Debajo del nombre: qué trabaja o la rutina y cuándo («Fuerza · hoy»). */
  subtitulo: string
  /** Las tres cifras en vidrio: [valor, etiqueta] («40», «min»). */
  cifras: [string, string][]
  /** El estado de la sesión, si viene de una fecha. */
  estado?: React.ReactNode
  alVolver: () => void
}

/**
 * Detalle de la rutina (lienzo V3, 23/12/2026): sobre la foto desenfocada, volver y el antetítulo
 * en vidrio, el nombre grande y las cifras en tres cuadros de vidrio.
 */
export function EncabezadoRutina({ nombre, antetitulo, subtitulo, cifras, estado, alVolver }: Props) {
  return (
    <section className="pt-[calc(env(safe-area-inset-top)+10px)]">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={alVolver}
          aria-label="Volver"
          className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95', VIDRIO)}
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <span className={cn('inline-flex min-w-0 items-center gap-2 truncate rounded-full px-3 py-1 text-[12.5px]', VIDRIO)}>
          <span className="truncate">{antetitulo}</span>
          {estado}
        </span>
      </div>
      <h1 className="mt-8 font-display text-[42px] leading-[1.02] font-light tracking-[-0.01em] break-words [text-wrap:balance]">{nombre}</h1>
      {subtitulo && <p className="mt-2 text-[15px] text-white/85">{subtitulo}</p>}
      <ul aria-label="Datos de la rutina" data-testid="datos-rutina" className="mt-5 grid grid-cols-3 gap-2">
        {cifras.map(([valor, etiqueta]) => (
          <li key={etiqueta} className={cn('flex h-[58px] flex-col justify-center rounded-2xl px-3', VIDRIO)}>
            <span className="font-display text-[22px] leading-none font-light tabular-nums">{valor}</span>
            <span className="mt-1 text-[11.5px] text-white/80">{etiqueta}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
