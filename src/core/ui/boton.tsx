import * as React from 'react'
import { cn } from '@/lib/cn'

type Variante = 'primario' | 'secundario' | 'texto' | 'invertido'
type Tamano = 'normal' | 'chico'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-accion text-accion-texto hover:bg-accion-hover',
  secundario: 'border border-linea-fuerte bg-superficie text-tinta hover:border-tinta-tenue',
  texto: 'text-tinta underline-offset-4 hover:underline',
  invertido: 'bg-tinta-invertida text-tinta hover:bg-white',
}

/** Todos los botones de un mismo tamaño tienen la misma altura, cambie o no el texto. */
const TAMANOS: Record<Tamano, string> = {
  normal: 'h-[var(--alto-boton)] px-7 text-[15px]',
  chico: 'h-10 px-5 text-sm',
}

export interface BotonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  tamano?: Tamano
  ancho?: boolean
}

export const Boton = React.forwardRef<HTMLButtonElement, BotonProps>(function Boton(
  { variante = 'primario', tamano = 'normal', ancho, className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-boton font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 select-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0',
        variante !== 'texto' && TAMANOS[tamano],
        VARIANTES[variante],
        ancho && 'w-full',
        className,
      )}
      {...props}
    />
  )
})
