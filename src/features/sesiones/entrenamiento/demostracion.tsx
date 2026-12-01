import * as React from 'react'
import { Dumbbell, Maximize2, Play, X } from 'lucide-react'
import { Foto } from '@/core/ui/foto'
import type { FotoEntrenamiento, VideoEjercicio } from '@/features/imagenes/biblioteca'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'

interface Props {
  claveFoto: string | null
  nombre: string
}

/**
 * Demostración del ejercicio: hoy una foto; cuando el ejercicio tenga video
 * (en la biblioteca), el mismo componente lo reproduce sin cambiar la
 * pantalla. «Reproducir» se habilita solo si hay video. Si el ejercicio no
 * tiene foto propia se dice que está pendiente: nunca se muestra la foto de
 * otro ejercicio como si fuera la demostración. Se monta con `key`
 * por ejercicio: al cambiar de ejercicio vuelve a la foto.
 */
export function DemostracionEjercicio({ claveFoto, nombre }: Props) {
  const foto = useFotoDeEjercicio(claveFoto)
  const video = foto?.video ?? null
  const [reproduciendo, setReproduciendo] = React.useState(false)
  const [ampliada, setAmpliada] = React.useState(false)
  const cerrar = React.useCallback(() => setAmpliada(false), [])

  const alt = `Demostración: ${nombre}`

  return (
    <>
      <div className="relative aspect-[16/9.4] overflow-hidden rounded-[16px] bg-superficie-hundida">
        {video && reproduciendo ? (
          <video
            src={video.src}
            poster={video.poster ?? foto?.src}
            className="size-full object-cover"
            autoPlay
            playsInline
            controls
            onLoadedMetadata={(ev) => aplicarVelocidad(ev.currentTarget, video.velocidad)}
            aria-label={`Video: ${nombre}`}
          />
        ) : foto ? (
          <Foto
            src={foto.src}
            alt={alt}
            sizes="(min-width: 480px) 448px, calc(100vw - 32px)"
            className="size-full"
            tamanos={foto.tamanos}
            ancho={foto.ancho}
            alto={foto.alto}
            encuadre={foto.encuadre}
          />
        ) : (
          <div
            role="img"
            aria-label={`${nombre}: demostración pendiente`}
            className="flex size-full flex-col items-center justify-center gap-2 bg-tarjeta text-tinta-tenue"
          >
            <Dumbbell aria-hidden className="size-7 rotate-45" strokeWidth={1.5} />
            <span aria-hidden className="text-[13px]">
              Demostración pendiente
            </span>
          </div>
        )}

        {!reproduciendo && (
          <button
            type="button"
            disabled={!video}
            onClick={() => setReproduciendo(true)}
            aria-label={video ? `Reproducir video de ${nombre}` : 'Video no disponible todavía'}
            title={video ? undefined : 'Video no disponible todavía'}
            className={cn(
              'absolute bottom-2.5 left-2.5 flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm',
              !video && 'opacity-45',
              !foto && 'bg-black/25',
            )}
          >
            <Play aria-hidden className="ml-0.5 size-[18px] fill-current" />
          </button>
        )}
        {foto && (
          <button
            type="button"
            onClick={() => setAmpliada(true)}
            aria-label="Ver la imagen en grande"
            className="absolute right-2.5 bottom-2.5 flex size-10 items-center justify-center rounded-[10px] text-white [filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.6))]"
          >
            <Maximize2 aria-hidden className="size-[18px]" strokeWidth={2} />
          </button>
        )}
      </div>

      {ampliada && foto && <Ampliada foto={foto} alt={alt} video={video} alCerrar={cerrar} />}
    </>
  )
}

function Ampliada({
  foto,
  alt,
  video,
  alCerrar,
}: {
  foto: FotoEntrenamiento
  alt: string
  video: VideoEjercicio | null
  alCerrar: () => void
}) {
  const boton = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    boton.current?.focus()
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [alCerrar])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Imagen en grande"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
    >
      {video ? (
        <video
          src={video.src}
          className="max-h-full max-w-full"
          autoPlay
          playsInline
          controls
          onLoadedMetadata={(ev) => aplicarVelocidad(ev.currentTarget, video.velocidad)}
        />
      ) : (
        <img src={foto.src} alt={alt} className="max-h-full max-w-full object-contain" />
      )}
      <button
        ref={boton}
        type="button"
        onClick={alCerrar}
        aria-label="Cerrar"
        className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 flex size-11 items-center justify-center rounded-full bg-white/15 text-white"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  )
}

/** Algunos videos se reproducen más lentos para que la técnica se vea con calma. */
function aplicarVelocidad(el: HTMLVideoElement, velocidad: number | undefined) {
  if (!velocidad || velocidad === 1) return
  el.defaultPlaybackRate = velocidad
  el.playbackRate = velocidad
}
