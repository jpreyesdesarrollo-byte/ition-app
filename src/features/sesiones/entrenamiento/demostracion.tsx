import * as React from 'react'
import { Dumbbell, Maximize2, Play, X } from 'lucide-react'
import { Foto } from '@/core/ui/foto'
import type { FotoEntrenamiento, VideoEjercicio } from '@/features/imagenes/biblioteca'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'

interface Props {
  claveFoto: string | null
  nombre: string
  /**
   * Entrenar (lienzo E2): la foto a todo el ancho, sin esquinas, con el velo de
   * la marca. `encima` va sobre la foto mientras no se reproduce el video;
   * `barra`, siempre (volver, avance, pausa, opciones).
   */
  portada?: { encima: React.ReactNode; barra: React.ReactNode; /** En una hoja: más baja y sin el área segura de arriba. */ enHoja?: boolean }
}

/**
 * Demostración del ejercicio: hoy una foto; cuando el ejercicio tenga video
 * (en la biblioteca), el mismo componente lo reproduce sin cambiar la
 * pantalla. «Reproducir» se habilita solo si hay video. Si el ejercicio no
 * tiene foto propia se dice que está pendiente: nunca se muestra la foto de
 * otro ejercicio como si fuera la demostración. Se monta con `key`
 * por ejercicio: al cambiar de ejercicio vuelve a la foto.
 */
export function DemostracionEjercicio({ claveFoto, nombre, portada }: Props) {
  const foto = useFotoDeEjercicio(claveFoto)
  const video = foto?.video ?? null
  const [reproduciendo, setReproduciendo] = React.useState(false)
  const [ampliada, setAmpliada] = React.useState(false)
  const cerrar = React.useCallback(() => setAmpliada(false), [])

  const alt = `Demostración: ${nombre}`

  return (
    <>
      <div
        className={cn(
          'relative overflow-hidden',
          portada ? 'bg-[#0B2A35]' : 'bg-superficie-hundida',
          portada ? (portada.enHoja ? '-mx-4 h-[min(40vh,300px)]' : '-mx-4 h-[min(48vh,360px)]') : 'aspect-[16/9.4] rounded-[16px]',
        )}
      >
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

        {portada && !reproduciendo && (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(7_86_109/0.55)_0%,rgb(7_86_109/0.05)_35%,rgb(7_86_109/0.88)_100%)]"
            />
            <div className={cn('absolute inset-x-0 bottom-0 pr-[72px] pl-5 text-white', portada.enHoja ? 'pb-5' : 'pb-11')}>{portada.encima}</div>
          </>
        )}
        {portada && !portada.enHoja && <div className="absolute inset-x-0 top-0 px-4 pt-[calc(env(safe-area-inset-top)+12px)]">{portada.barra}</div>}

        {!reproduciendo && (
          <button
            type="button"
            disabled={!video}
            onClick={() => setReproduciendo(true)}
            aria-label={video ? `Reproducir video de ${nombre}` : 'Video no disponible todavía'}
            title={video ? undefined : 'Video no disponible todavía'}
            className={cn(
              'absolute flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm',
              portada ? cn('right-4 border border-white/50 bg-white/10', portada.enHoja ? 'bottom-5' : 'bottom-12') : 'bottom-2.5 left-2.5',
              !video && 'opacity-45',
              !foto && 'bg-black/25',
            )}
          >
            <Play aria-hidden className="ml-0.5 size-[18px] fill-current" />
          </button>
        )}
        {foto && !portada && (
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
