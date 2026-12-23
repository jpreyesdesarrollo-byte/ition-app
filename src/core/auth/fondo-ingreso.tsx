import type * as React from 'react'
import { MARCA } from '@/core/theme/marca'
import { Monograma } from '@/core/theme/monograma'
import { cn } from '@/lib/cn'
import { useEspacioTeclado } from '@/lib/teclado'
import { useBarraDeEstado } from '@/lib/use-nativo'

/**
 * Fondo del ingreso (lienzo «App · Pantalla de ingreso», G1): una foto de
 * entrenamiento a pantalla completa, desenfocada y con el velo del azul de la
 * marca, como los pasos con foto. Arriba el «iT» con «ITION»; el contenido va abajo.
 */
export function FondoIngreso({ children }: { children: React.ReactNode }) {
  useBarraDeEstado('clara')
  const foto = MARCA.fotoIngreso
  // El formulario va abajo: con el teclado abierto, sube para quedar arriba de él.
  const teclado = useEspacioTeclado()
  return (
    <div className="relative min-h-dvh bg-[#05242d] text-white">
      <div aria-hidden className="fixed inset-0 overflow-hidden">
        <img src={foto.src} alt="" className="size-full scale-110 object-cover blur-[6px] saturate-90" style={{ objectPosition: foto.encuadre }} />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,86,109,.55)_0%,rgba(6,58,73,.78)_45%,rgba(5,36,45,.94)_100%)]" />
      </div>
      <div
        className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)]"
        style={{ paddingBottom: teclado > 0 ? teclado + 16 : 'calc(env(safe-area-inset-bottom) + 2rem)' }}
      >
        <div className="flex items-center gap-3">
          <Monograma alto={34} />
          <span className="font-display text-[22px] font-light tracking-[0.32em]">ITION</span>
        </div>
        <div className={teclado > 0 ? 'mt-auto pt-6' : 'mt-auto pt-16'}>{children}</div>
      </div>
    </div>
  )
}

/** Campo de vidrio claro sobre la foto. */
export const claseCampoVidrio =
  'mt-2 block h-[52px] w-full rounded-2xl border border-white/40 bg-white/15 px-4 text-[16px] text-white placeholder:text-white/55 outline-none backdrop-blur-md focus:border-white'

/** El botón principal sobre la foto: pastilla blanca con el texto en el azul de la marca. */
export function BotonBlanco({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'flex h-[52px] w-full items-center justify-center rounded-full bg-white text-[16px] font-semibold text-marca transition-transform active:scale-[.98] disabled:opacity-70',
        className,
      )}
    />
  )
}

/** Un aviso sobre la foto: texto blanco con el punto rojo (el color solo no alcanza). */
export function AvisoIngreso({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-2xl border border-white/30 bg-black/20 px-4 py-3 text-[14px] leading-snug">
      <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-peligro" />
      <span>{children}</span>
    </p>
  )
}
