import * as React from 'react'
import { MARCA } from '@/core/theme/marca'
import { cn } from '@/lib/cn'

interface FotoProps {
  src: string | null
  alt: string
  className?: string
  /** Encuadre de la imagen (object-position), por ejemplo «50% 20%». */
  encuadre?: string
  /** Versiones por ancho: el navegador baja solo la que necesita. */
  tamanos?: { src: string; ancho: number }[]
  /** Ancho que ocupa en pantalla (atributo sizes). */
  sizes?: string
  /** Medidas reales del archivo, para reservar el lugar. */
  ancho?: number
  alto?: number
  /** Degradado inferior para que el texto encima se lea. */
  velo?: boolean
  prioridad?: boolean
  children?: React.ReactNode
}

/**
 * Fotografía protagonista con texto encima. Si la rutina no tiene foto, o
 * si la foto no carga, usa la foto de respaldo de la marca: nunca un bloque
 * vacío.
 */
export function Foto({ src, alt, className, encuadre, tamanos, sizes, ancho, alto, velo, prioridad, children }: FotoProps) {
  const [fallo, setFallo] = React.useState<string | null>(null)
  const elegida = src && src !== fallo ? src : MARCA.fotoRespaldo
  const sinNada = fallo === MARCA.fotoRespaldo && elegida === MARCA.fotoRespaldo
  // El srcset solo vale para la foto pedida, no para la de respaldo.
  const srcSet = elegida === src && tamanos?.length ? tamanos.map((t) => `${t.src} ${t.ancho}w`).join(', ') : undefined

  return (
    <div className={cn('relative isolate overflow-hidden bg-[linear-gradient(160deg,var(--foto-b),var(--foto-a))]', className)}>
      {!sinNada && (
        <img
          key={elegida}
          src={elegida}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          width={elegida === src ? ancho : undefined}
          height={elegida === src ? alto : undefined}
          alt={alt}
          loading={prioridad ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFallo(elegida)}
          style={encuadre ? { objectPosition: encuadre } : undefined}
          className="absolute inset-0 -z-10 size-full object-cover"
        />
      )}
      {velo && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.38)_42%,transparent_72%)]"
        />
      )}
      {children}
    </div>
  )
}
