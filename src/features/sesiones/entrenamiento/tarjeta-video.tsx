import * as React from 'react'
import { Dumbbell, Maximize2, Pause, Play } from 'lucide-react'
import { Foto } from '@/core/ui/foto'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'
import { aplicarVelocidad, pantallaCompleta } from '@/lib/pantalla-completa'

const SOBRE = 'border border-white/50 bg-black/30 backdrop-blur-sm'

/**
 * El video del ejercicio en una tarjeta (lienzo E1, 24/12/2026): en bucle y sin sonido, con
 * «Demostración» para pausarlo; tocar la tarjeta o el botón de la esquina lo abre a pantalla
 * completa. Sin video, la foto; sin foto, «Demostración pendiente».
 */
export function TarjetaVideo({ claveFoto, nombre }: { claveFoto: string | null | undefined; nombre: string }) {
  const foto = useFotoDeEjercicio(claveFoto ?? null)
  const video = foto?.video ?? null
  const ref = React.useRef<HTMLVideoElement>(null)
  const [pausado, setPausado] = React.useState(false)
  const alternar = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) {
      void v.play().catch(() => {})
      setPausado(false)
    } else {
      v.pause()
      setPausado(true)
    }
  }
  return (
    <div data-tarjeta-video className="relative aspect-video w-full overflow-hidden rounded-[20px] border border-white/30 bg-[#0B2A35]">
      {video ? (
        <>
          <video
            ref={ref}
            src={video.src}
            poster={video.poster ?? foto?.src}
            muted
            loop
            playsInline
            autoPlay
            onLoadedMetadata={(ev) => aplicarVelocidad(ev.currentTarget, video.velocidad)}
            aria-label={`Video: ${nombre}`}
            className="size-full object-cover"
          />
          <button
            type="button"
            onClick={() => pantallaCompleta(ref.current)}
            aria-label={`Ver el video de ${nombre} en pantalla completa`}
            className="absolute inset-0"
          />
          <button
            type="button"
            onClick={alternar}
            aria-label={pausado ? 'Reproducir la demostración' : 'Pausar la demostración'}
            className={cn('absolute bottom-3 left-3 flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-white', SOBRE)}
          >
            {pausado ? <Play aria-hidden className="size-3.5 fill-current" /> : <Pause aria-hidden className="size-3.5" strokeWidth={2.25} />}
            Demostración
          </button>
          <span aria-hidden className={cn('pointer-events-none absolute top-3 right-3 flex size-10 items-center justify-center rounded-full text-white', SOBRE)}>
            <Maximize2 className="size-[17px]" strokeWidth={1.75} />
          </span>
        </>
      ) : foto ? (
        <Foto src={foto.src} alt={`Demostración: ${nombre}`} sizes="(min-width: 480px) 448px, calc(100vw - 32px)" className="size-full" tamanos={foto.tamanos} ancho={foto.ancho} alto={foto.alto} encuadre={foto.encuadre} />
      ) : (
        <div role="img" aria-label={`${nombre}: demostración pendiente`} className="flex size-full flex-col items-center justify-center gap-2 text-white/70">
          <Dumbbell aria-hidden className="size-7 rotate-45" strokeWidth={1.5} />
          <span aria-hidden className="text-[13px]">
            Demostración pendiente
          </span>
        </div>
      )}
    </div>
  )
}
