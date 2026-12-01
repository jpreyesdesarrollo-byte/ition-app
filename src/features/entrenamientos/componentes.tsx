import type * as React from 'react'
import { CalendarDays, Check, ChevronRight, Clock, Layers, Play, type LucideIcon } from 'lucide-react'
import type { EntrenamientoAgendado } from '@/domain/agenda'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { cn } from '@/lib/cn'
import { desdeFechaISO, nombreDiaCorto, numeroDia, type FechaISO } from '@/lib/fechas'

/*
 * Piezas de la pantalla Entrenamientos. No deciden qué se muestra ni adónde
 * se va: reciben un entrenamiento de la agenda (`domain/agenda`) y avisan
 * cuando se tocan.
 */

/** «Hoy» o «Mié 18». */
export function diaCorto(fecha: FechaISO, hoy: FechaISO): string {
  return fecha === hoy ? 'Hoy' : `${nombreDiaCorto(desdeFechaISO(fecha))} ${numeroDia(desdeFechaISO(fecha))}`
}

/** Programa (si hace falta) y enfoque, sin repetir el mismo texto: «Movilidad · Movilidad y core». */
function lineaDetalle(partes: (string | null | false)[]): string {
  const vistas = new Set<string>()
  return partes
    .filter((p): p is string => !!p)
    .filter((p) => {
      const clave = p.toLocaleLowerCase('es')
      if (vistas.has(clave)) return false
      vistas.add(clave)
      return true
    })
    .join(' · ')
}

function ejerciciosTexto(n: number): string {
  return n === 1 ? '1 ejercicio' : `${n} ejercicios`
}

/** Etiqueta verde sobre la foto: el estado del entrenamiento destacado. */
function etiquetaDestacado(e: EntrenamientoAgendado, hoy: FechaISO): string {
  if (e.estado === 'en_curso') return e.fecha === hoy ? 'En curso' : `En curso · ${diaCorto(e.fecha, hoy)}`
  if (e.estado === 'pendiente') return 'Para hoy'
  return `Próximo · ${diaCorto(e.fecha, hoy)}`
}

// ── Destacado ──────────────────────────────────────────────────────────────

interface PropsDestacado {
  entrenamiento: EntrenamientoAgendado
  hoy: FechaISO
  /** Nombre del programa debajo de la rutina, cuando hay más de uno. */
  conPrograma: boolean
  alAccion: () => void
}

/**
 * Tarjeta del entrenamiento destacado: la foto de la biblioteca a la
 * derecha y, sobre el degradado, el estado, la rutina y la acción. La acción
 * la decide el estado: continuar, iniciar o, si el día no llegó, ver la rutina.
 */
export function TarjetaDestacada({ entrenamiento: e, hoy, conPrograma, alAccion }: PropsDestacado) {
  const minutos = estimarDuracionMinutos(e.dia)
  const ejercicios = cantidadEjercicios(e.dia)
  const accion = e.estado === 'en_curso' ? 'Continuar entrenamiento' : e.estado === 'pendiente' ? 'Iniciar entrenamiento' : 'Ver rutina'
  const detalle = lineaDetalle([conPrograma && e.asignacion.plantilla.nombre, e.dia.enfoque])

  return (
    <section aria-label="Entrenamiento destacado" className="relative isolate overflow-hidden rounded-[20px] bg-[#111] text-white">
      <FotoDeEntrenamiento
        categoria={e.dia.categoria}
        fotoPropia={e.asignacion.plantilla.foto}
        alt={`Fotografía de ${e.dia.nombre}`}
        sizes="(min-width: 480px) 300px, 64vw"
        prioridad
        className="absolute inset-y-0 right-0 -z-10 w-[64%]"
      />
      {/* Degradado solo donde va el texto, como la portada de Mi programa. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#111_38%,rgb(17_17_17/0.8)_56%,rgb(17_17_17/0)_84%)]" />

      <div className="flex min-h-[186px] w-[68%] flex-col justify-center px-[18px] py-[18px]">
        <span className="self-start rounded-full bg-[#a6dc96] px-2.5 py-[3px] text-[12px] font-semibold text-[#18431c]">
          {etiquetaDestacado(e, hoy)}
        </span>
        <h2 id="titulo-destacado" className="mt-2.5 text-[24px] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
          {e.dia.nombre}
        </h2>
        {detalle && <p className="mt-1 truncate text-[13.5px] text-white/90">{detalle}</p>}
        <p className="mt-2.5 flex items-center gap-3 text-[13.5px] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Layers aria-hidden className="size-4" strokeWidth={1.9} />
            {ejerciciosTexto(ejercicios)}
          </span>
          <span aria-hidden className="h-4 w-px bg-white/40" />
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden className="size-4" strokeWidth={1.9} />
            <span>
              <span aria-hidden>~ </span>
              <span className="sr-only">Aproximadamente </span>
              {minutos} min
            </span>
          </span>
        </p>
        <button
          type="button"
          onClick={alAccion}
          className="mt-3.5 inline-flex h-10 items-center justify-center gap-2 self-start rounded-[10px] bg-white px-4 text-[14.5px] font-semibold text-[#111] transition-transform duration-200 active:scale-[0.98]"
        >
          {e.estado !== 'programado' && <Play aria-hidden className="size-4" strokeWidth={2.2} />}
          {accion}
        </button>
      </div>
    </section>
  )
}

/** En el lugar del destacado, cuando no hay nada para entrenar: lo dice, sin inventar. */
export function SinDestacado({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <section aria-label="Entrenamiento destacado" className="rounded-[20px] bg-tarjeta px-5 py-6">
      <h2 id="titulo-destacado" className="text-[18px] leading-tight font-semibold tracking-[-0.01em]">
        {titulo}
      </h2>
      <p className="mt-1.5 text-[14px] leading-snug text-tinta-suave">{texto}</p>
    </section>
  )
}

// ── Accesos ────────────────────────────────────────────────────────────────

interface PropsAcceso {
  icono: LucideIcon
  titulo: string
  texto: string
  /** Sin acción, el acceso se ve pero no lleva a ningún lado. */
  alTocar: (() => void) | null
  claseIcono?: string
}

/** Acceso compacto: ícono verde, título, una línea y la flecha. */
export function Acceso({ icono: Icono, titulo, texto, alTocar, claseIcono }: PropsAcceso) {
  const contenido = (
    <>
      <Icono aria-hidden className={cn('size-[22px] shrink-0 text-activo', claseIcono)} strokeWidth={2} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-tight font-semibold tracking-[-0.01em]">{titulo}</span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-tinta-suave">{texto}</span>
      </span>
      {alTocar && <ChevronRight aria-hidden className="-mr-0.5 size-4 shrink-0 text-tinta" strokeWidth={2.2} />}
    </>
  )
  const clase = 'flex min-h-[64px] w-full items-center gap-2 rounded-[16px] bg-tarjeta py-3 pr-2.5 pl-3 text-left'
  return alTocar ? (
    <button type="button" onClick={alTocar} className={cn(clase, 'transition-transform duration-200 active:scale-[0.98]')}>
      {contenido}
    </button>
  ) : (
    <div className={cn(clase, 'opacity-70')}>{contenido}</div>
  )
}

// ── Próximos ───────────────────────────────────────────────────────────────

interface PropsFila {
  entrenamiento: EntrenamientoAgendado
  hoy: FechaISO
  conPrograma: boolean
  alAbrir: () => void
}

const ESTADO_TEXTO: Record<EntrenamientoAgendado['estado'], string> = {
  en_curso: 'En curso',
  completado: 'Completado',
  pendiente: 'Pendiente',
  programado: 'Programado',
}

/** Una fila de «Próximos entrenamientos»: el día a la izquierda y la rutina; toca para ver el detalle. */
export function FilaProximo({ entrenamiento: e, hoy, conPrograma, alAbrir }: PropsFila) {
  const esHoy = e.fecha === hoy
  const resaltada = esHoy && (e.estado === 'pendiente' || e.estado === 'en_curso')
  const dia = diaCorto(e.fecha, hoy)
  const detalle = lineaDetalle([
    (e.estado === 'en_curso' || e.estado === 'completado') && ESTADO_TEXTO[e.estado],
    conPrograma && e.asignacion.plantilla.nombre,
    e.dia.enfoque,
  ])

  return (
    <li>
      <button
        type="button"
        onClick={alAbrir}
        aria-label={`${dia}: ${e.dia.nombre}${conPrograma ? `, programa ${e.asignacion.plantilla.nombre}` : ''}. ${ESTADO_TEXTO[e.estado]}`}
        className={cn(
          'flex min-h-[64px] w-full items-stretch overflow-hidden rounded-[14px] text-left transition-transform duration-200 active:scale-[0.99]',
          resaltada ? 'bg-activo-suave' : 'bg-tarjeta',
        )}
      >
        <span
          className={cn(
            'flex w-[100px] shrink-0 items-center gap-1.5 px-3 text-[14.5px] font-medium whitespace-nowrap',
            resaltada ? 'bg-activo/10 text-activo' : 'bg-tarjeta-fuerte/60 text-tinta-suave',
          )}
        >
          <CalendarDays aria-hidden className="size-[19px] shrink-0" strokeWidth={1.8} />
          {dia}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-3.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16px] leading-tight font-semibold tracking-[-0.01em]">{e.dia.nombre}</span>
            {detalle && <span className="mt-0.5 block truncate text-[13px] text-tinta-suave">{detalle}</span>}
          </span>
          <IconoFila estado={e.estado} esHoy={esHoy} />
        </span>
      </button>
    </li>
  )
}

function IconoFila({ estado, esHoy }: { estado: EntrenamientoAgendado['estado']; esHoy: boolean }): React.ReactNode {
  if (estado === 'completado') {
    return (
      <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-hecho/15 text-hecho">
        <Check className="size-4" strokeWidth={2.5} />
      </span>
    )
  }
  if (esHoy) {
    return (
      <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-activo text-activo-texto">
        <Play className="ml-0.5 size-3.5 fill-current" strokeWidth={2} />
      </span>
    )
  }
  return <ChevronRight aria-hidden className="size-[18px] shrink-0 text-tinta" strokeWidth={2} />
}

// ── Elegir programa ────────────────────────────────────────────────────────

/** Una fila de la hoja «Mis programas». */
export function FilaPrograma({ nombre, estado, alAbrir }: { nombre: string; estado: string; alAbrir: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={alAbrir}
        className="flex min-h-[56px] w-full items-center gap-3 rounded-[14px] bg-tarjeta px-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold">{nombre}</span>
          <span className="block text-[13px] text-tinta-suave">{estado}</span>
        </span>
        <ChevronRight aria-hidden className="size-[18px] shrink-0" strokeWidth={2} />
      </button>
    </li>
  )
}
