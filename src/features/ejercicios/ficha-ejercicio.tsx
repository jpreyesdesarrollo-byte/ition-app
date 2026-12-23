import * as React from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Dumbbell, Maximize2, Pause, Play, X } from 'lucide-react'
import { Link } from 'react-router'
import { Foto } from '@/core/ui/foto'
import type { EjercicioAsignado } from '@/domain/modelos'
import { pasosDeTecnica } from '@/features/biblioteca/buscar'
import { fichaDeBiblioteca } from '@/features/biblioteca/destacadas'
import { textoZona } from '@/features/biblioteca/modelos'
import { useEjercicios } from '@/features/catalogo/usar-catalogo'
import type { FotoEntrenamiento } from '@/features/imagenes/biblioteca'
import { FondoFoto, VIDRIO } from '@/features/imagenes/fondo-foto'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'
import { textoCarga, textoDescanso, textoRepeticiones } from './formato'
import { useBarraDeEstado } from '@/lib/use-nativo'

interface Props {
  /** Los ejercicios del día, en orden. */
  ejercicios: EjercicioAsignado[]
  /** El que se tocó (índice en `ejercicios`). */
  inicial: number
  alCerrar: () => void
  /** La dirección de la ficha completa de la biblioteca; sin ella no se ofrece el link. */
  aFicha?: ((id: string) => string) | undefined
  /** Ids de los ejercicios ya hechos (durante el entrenamiento): llevan un tilde en la tira. */
  hechos?: ReadonlySet<string> | undefined
  /** El nombre de la rutina o del día, arriba de «Ejercicio 1 de 3». */
  titulo?: string | undefined
}

/**
 * Lienzo V3 (23/12/2026): todo sobre la foto desenfocada del ejercicio, sin franja oscura arriba;
 * el video en una tarjeta con margen (se puede ver a pantalla completa), las flechas arriba con
 * «Ejercicio 1 de 3» y la cruz a la derecha, y los datos en cuadros de vidrio.
 *
 * Antes: el ejercicio a pantalla completa (lienzo D3, 05/12/2026): el video arriba entero (los videos
 * son horizontales), en bucle, sin sonido y sin los controles del celular; se toca para pausar.
 * Debajo, el nombre con las flechas, la tira con los ejercicios del día para saltar a cualquiera,
 * lo que indicó el entrenador en una fila y cómo se hace. Se pasa de uno a otro sin cerrar: flechas,
 * tira, deslizando el video o con el teclado. Sin barra de botones abajo (15/12): deja ver el ejercicio.
 * Ocupa toda la pantalla: no se ve la rutina de atrás.
 */
export function FichaEjercicio({ ejercicios, inicial, alCerrar, aFicha, hechos, titulo }: Props) {
  // En el iPhone: la hora y la batería en blanco sobre la foto (o el azul) de arriba.
  useBarraDeEstado('clara')
  const [indice, setIndice] = React.useState(() => Math.min(Math.max(inicial, 0), Math.max(ejercicios.length - 1, 0)))
  const e = ejercicios[indice]
  const total = ejercicios.length
  const cerrar = React.useRef<HTMLButtonElement>(null)
  const contenido = React.useRef<HTMLDivElement>(null)

  const ir = React.useCallback((i: number) => setIndice((actual) => (i >= 0 && i < total ? i : actual)), [total])

  React.useEffect(() => {
    cerrar.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  React.useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') alCerrar()
      else if (ev.key === 'ArrowRight') ir(indice + 1)
      else if (ev.key === 'ArrowLeft') ir(indice - 1)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [alCerrar, ir, indice])

  // Al cambiar de ejercicio se vuelve arriba.
  React.useEffect(() => {
    contenido.current?.scrollTo?.({ top: 0 })
  }, [indice])

  if (!e) return null
  const anterior = ejercicios[indice - 1]
  const siguiente = ejercicios[indice + 1]

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titulo-ficha" className="animate-deslizar fixed inset-0 z-50 flex justify-center bg-[#05242d] text-white">
      <FondoDelEjercicio ejercicio={e} />
      <div className="relative flex w-full max-w-[480px] flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
          {total > 1 ? (
            <div className="flex items-center gap-2">
              <Flecha direccion="anterior" disabled={!anterior} onClick={() => ir(indice - 1)} />
              <div className="min-w-[92px] text-center leading-tight">
                {titulo && <p className="truncate text-[12px] text-white/75">{titulo}</p>}
                <p className="text-[14px] font-semibold tabular-nums">
                  Ejercicio {indice + 1} de {total}
                </p>
              </div>
              <Flecha direccion="siguiente" disabled={!siguiente} onClick={() => ir(indice + 1)} />
            </div>
          ) : (
            <p className="truncate text-[14px] text-white/80">{titulo}</p>
          )}
          <button
            ref={cerrar}
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar"
            className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-white active:scale-95', VIDRIO)}
          >
            <X aria-hidden className="size-5" strokeWidth={1.75} />
          </button>
        </div>

        <div ref={contenido} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          <div className="px-5">
            <VideoEjercicio key={e.id} ejercicio={e} alDeslizar={(dir) => ir(indice + dir)} />
          </div>

          <div className="px-5 pt-4">
            <Encabezado ejercicio={e} />
          </div>

          <div className="px-5">
            <Detalle ejercicio={e} aFicha={aFicha} />
          </div>

          {total > 1 && <Tira ejercicios={ejercicios} actual={indice} hechos={hechos} alElegir={ir} />}
        </div>
      </div>
    </div>
  )
}

/** De fondo, la foto del ejercicio desenfocada (si no tiene, la del gimnasio). */
function FondoDelEjercicio({ ejercicio: e }: { ejercicio: EjercicioAsignado }) {
  const foto = useFotoDeEjercicio(e.ejercicio.claveFoto ?? null)
  return <FondoFoto src={foto?.tamanos[0]?.src ?? foto?.src ?? null} encuadre={foto?.encuadre} categoria="fuerza-cuerpo-completo" fijo={false} />
}

/** El video entero (16:9) en una tarjeta con bordes redondeados; se puede ver a pantalla completa. Sin video, la foto; sin foto, «pendiente». */
function VideoEjercicio({ ejercicio: e, alDeslizar }: { ejercicio: EjercicioAsignado; alDeslizar: (dir: 1 | -1) => void }) {
  const foto = useFotoDeEjercicio(e.ejercicio.claveFoto ?? null)
  const video = foto?.video ?? null
  const ref = React.useRef<HTMLVideoElement>(null)
  const [pausado, setPausado] = React.useState(false)
  const toque = React.useRef<{ x: number; y: number } | null>(null)

  const alternar = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) {
      void v.play?.()?.catch?.(() => {})
      setPausado(false)
    } else {
      v.pause()
      setPausado(true)
    }
  }

  return (
    <div
      onTouchStart={(ev) => {
        const t = ev.touches[0]
        toque.current = t ? { x: t.clientX, y: t.clientY } : null
      }}
      onTouchEnd={(ev) => {
        const t = ev.changedTouches[0]
        const ini = toque.current
        toque.current = null
        if (!t || !ini) return
        const dx = t.clientX - ini.x
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - ini.y)) alDeslizar(dx < 0 ? 1 : -1)
      }}
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-[20px] border border-white/30 bg-[#0B2A35]">
        {video ? (
          <>
            <video
              ref={ref}
              src={video.src}
              poster={video.poster ?? foto?.src}
              className="size-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onClick={alternar}
              onLoadedMetadata={(ev) => aplicarVelocidad(ev.currentTarget, video.velocidad)}
              aria-label={`Demostración: ${e.ejercicio.nombre}`}
            />
            <button
              type="button"
              onClick={alternar}
              aria-label={pausado ? 'Reproducir la demostración' : 'Pausar la demostración'}
              className={cn('absolute bottom-3 left-3 flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] text-white', SOBRE_VIDEO)}
            >
              {pausado ? <Play aria-hidden className="size-3.5 fill-current" /> : <Pause aria-hidden className="size-3.5" strokeWidth={2.25} />}
              Demostración
            </button>
            <button
              type="button"
              onClick={() => pantallaCompleta(ref.current)}
              aria-label="Ver el video en pantalla completa"
              className={cn('absolute top-3 right-3 flex size-11 items-center justify-center rounded-full text-white', SOBRE_VIDEO)}
            >
              <Maximize2 aria-hidden className="size-[18px]" strokeWidth={1.75} />
            </button>
          </>
        ) : foto ? (
          <FotoEjercicio foto={foto} alt={`Demostración: ${e.ejercicio.nombre}`} sizes="(min-width: 480px) 480px, 100vw" className="size-full" />
        ) : (
          <div role="img" aria-label={`${e.ejercicio.nombre}: demostración pendiente`} className="flex size-full flex-col items-center justify-center gap-2 bg-white/10 text-white/70">
            <Dumbbell aria-hidden className="size-7 rotate-45" strokeWidth={1.5} />
            <span aria-hidden className="text-[13px]">
              Demostración pendiente
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function FotoEjercicio({ foto, alt, sizes, className }: { foto: FotoEntrenamiento; alt: string; sizes: string; className: string }) {
  return <Foto src={foto.src} alt={alt} sizes={sizes} className={className} tamanos={foto.tamanos} ancho={foto.ancho} alto={foto.alto} encuadre={foto.encuadre} />
}

function Encabezado({ ejercicio: e }: { ejercicio: EjercicioAsignado }) {
  const biblioteca = useEjercicios()
  const ficha = biblioteca.data ? fichaDeBiblioteca(biblioteca.data, e.ejercicio.nombre, e.ejercicio.claveFoto) : null
  return (
    <>
      {ficha && <p className="text-[12px] font-semibold tracking-[0.12em] text-white/75 uppercase">{textoZona(ficha.grupo)}</p>}
      <h2 id="titulo-ficha" className="mt-1 font-display text-[30px] leading-[1.06] font-light tracking-[-0.01em] break-words [text-wrap:balance]">
        {e.ejercicio.nombre}
      </h2>
    </>
  )
}

function Flecha({ direccion, disabled, onClick }: { direccion: 'anterior' | 'siguiente'; disabled: boolean; onClick: () => void }) {
  const Icono = direccion === 'anterior' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      disabled={disabled}
      data-tacto="seleccion"
      onClick={onClick}
      aria-label={direccion === 'anterior' ? 'Ejercicio anterior' : 'Ejercicio siguiente'}
      className={cn('flex size-11 items-center justify-center rounded-full text-white active:scale-95 disabled:opacity-35', VIDRIO)}
    >
      <Icono aria-hidden className="size-5" strokeWidth={1.75} />
    </button>
  )
}

/** Los ejercicios del día en miniaturas: el de ahora con borde turquesa, los hechos con tilde. */
function Tira({
  ejercicios,
  actual,
  hechos,
  alElegir,
}: {
  ejercicios: EjercicioAsignado[]
  actual: number
  hechos?: ReadonlySet<string> | undefined
  alElegir: (i: number) => void
}) {
  const lista = React.useRef<HTMLOListElement>(null)
  React.useEffect(() => {
    const boton = lista.current?.querySelectorAll('button')[actual]
    boton?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [actual])
  return (
    <ol ref={lista} aria-label="Ejercicios del día" className="mt-6 flex gap-2.5 overflow-x-auto px-5 pt-1 pb-2 [scrollbar-width:none]">
      {ejercicios.map((x, i) => (
        <li key={x.id} className="shrink-0">
          <Miniatura ejercicio={x} numero={i + 1} actual={i === actual} hecho={hechos?.has(x.id) ?? false} onClick={() => alElegir(i)} />
        </li>
      ))}
    </ol>
  )
}

function Miniatura({ ejercicio: x, numero, actual, hecho, onClick }: { ejercicio: EjercicioAsignado; numero: number; actual: boolean; hecho: boolean; onClick: () => void }) {
  const foto = useFotoDeEjercicio(x.ejercicio.claveFoto ?? null)
  return (
    <button
      type="button"
      data-tacto="seleccion"
      onClick={onClick}
      aria-current={actual ? 'true' : undefined}
      aria-label={`${numero}. ${x.ejercicio.nombre}${hecho ? ' (hecho)' : ''}`}
      className="flex w-[58px] flex-col items-center"
    >
      <span className={cn('relative block size-[58px] overflow-hidden rounded-[14px]', actual ? 'outline-2 outline-offset-2 outline-white' : 'opacity-60')}>
        {foto ? (
          <FotoEjercicio foto={foto} alt="" sizes="58px" className="size-full" />
        ) : (
          <span className="flex size-full items-center justify-center bg-white/10 text-white/70">
            <Dumbbell aria-hidden className="size-5 rotate-45" strokeWidth={1.5} />
          </span>
        )}
        {hecho && (
          <span aria-hidden className="absolute top-1 right-1 flex size-[18px] items-center justify-center rounded-full bg-white text-marca-elegido">
            <Check className="size-3" strokeWidth={3} />
          </span>
        )}
      </span>
      <span aria-hidden className={cn('mt-1.5 text-[11.5px] tabular-nums', actual ? 'font-semibold text-white' : 'text-white/65')}>
        {numero}
      </span>
    </button>
  )
}

/** Lo que indicó el entrenador en una fila, cómo se hace y el link a la ficha completa. */
function Detalle({ ejercicio: e, aFicha }: { ejercicio: EjercicioAsignado; aFicha?: ((id: string) => string) | undefined }) {
  const biblioteca = useEjercicios()
  const ficha = biblioteca.data ? fichaDeBiblioteca(biblioteca.data, e.ejercicio.nombre, e.ejercicio.claveFoto) : null
  const pasos = pasosDeTecnica(ficha?.tecnica ?? null)
  const carga = e.conPeso === false ? null : textoCarga(e)
  const datos: [string, string][] = [
    ['Series', String(e.series)],
    [e.medida === 'tiempo' ? 'Duración' : 'Reps', textoRepeticiones(e).replace(/ repetici(ón|ones)/, '').replace(' por lado', ' x lado')],
    ['Descanso', e.descansoSegundos % 60 ? `${e.descansoSegundos} s` : textoDescanso(e.descansoSegundos)],
    ...(carga ? ([['Carga', carga]] as [string, string][]) : []),
  ]

  return (
    <div className="space-y-6 pt-3">
      <ul aria-label="Datos del ejercicio" className="flex gap-2">
        {datos.map(([etiqueta, valor]) => (
          <li key={etiqueta} className={cn('flex h-[58px] min-w-0 flex-1 flex-col justify-center rounded-2xl px-2.5', VIDRIO)}>
            <span className="block truncate text-[11.5px] text-white/80">{etiqueta}</span>
            <span className="mt-0.5 block truncate font-display text-[17px] leading-tight font-normal tabular-nums">{valor}</span>
          </li>
        ))}
      </ul>

      {pasos.length > 0 && (
        <section aria-labelledby="titulo-como-hoja">
          <h3 id="titulo-como-hoja" className="font-display text-[22px] leading-none font-normal">
            Cómo se hace
          </h3>
          <ol aria-label="Cómo se hace" className="mt-3 space-y-3">
            {pasos.map((p, i) => (
              <li key={i} className="flex gap-3.5">
                <span className="w-6 shrink-0 font-display text-[28px] leading-none font-light text-white/60 tabular-nums">{i + 1}</span>
                <span className="pt-0.5 text-[15px] leading-normal text-white/92">{p}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {ficha && aFicha && (
        <Link to={aFicha(ficha.id)} className={cn('flex h-12 items-center justify-between rounded-full px-5 text-[15px] active:opacity-70', VIDRIO)}>
          Ver la ficha completa
          <ArrowRight aria-hidden className="size-5" strokeWidth={1.75} />
        </Link>
      )}
    </div>
  )
}

/** Los botones sobre el video: oscuros, para que se vean sobre un fondo claro. */
const SOBRE_VIDEO = 'border border-white/50 bg-black/35 backdrop-blur-sm'

/** El video a pantalla completa: en el iPhone, el reproductor del sistema; en la compu, la pantalla entera. */
function pantallaCompleta(v: HTMLVideoElement | null) {
  if (!v) return
  const conIos = v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
  try {
    if (v.requestFullscreen) void v.requestFullscreen().catch(() => conIos.webkitEnterFullscreen?.())
    else conIos.webkitEnterFullscreen?.()
  } catch {
    // Si el celular no deja, el video sigue en la tarjeta.
  }
}

/** Algunos videos se reproducen más lentos para que la técnica se vea con calma. */
function aplicarVelocidad(el: HTMLVideoElement, velocidad: number | undefined) {
  if (!velocidad || velocidad === 1) return
  el.defaultPlaybackRate = velocidad
  el.playbackRate = velocidad
}
