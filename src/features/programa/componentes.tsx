import * as React from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react'
import { categoriaDePortada } from '@/domain/entrenamiento'
import type { AsignacionRutina } from '@/domain/modelos'
import type { AvancePrograma, DiaDelPrograma, LimitesPrograma } from '@/domain/programa'
import type { EstadoPrograma } from '@/domain/vigencia'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { cn } from '@/lib/cn'
import {
  aFechaISO,
  desdeFechaISO,
  fechaCorta,
  fechaDiaMes,
  nombreDia,
  nombreDiaCorto,
  numeroDia,
  sumarDias,
  type FechaISO,
} from '@/lib/fechas'

/** Cómo se nombra el estado de un programa (la regla de `domain/vigencia`). */
export const ETIQUETA_ESTADO_PROGRAMA: Record<EstadoPrograma, string> = {
  pendiente: 'Por empezar',
  activo: 'Plan actual',
  pausado: 'Pausado',
  finalizado: 'Finalizado',
}

// ── Portada ────────────────────────────────────────────────────────────────

/** Texto de la semana en la portada: por empezar, en curso, pausado o finalizado. */
function textoSemana(limites: LimitesPrograma, semanaActual: number, a: AsignacionRutina): string {
  if (limites.etapa === 'pendiente') return `Empieza el ${fechaDiaMes(a.fechaInicio)}`
  // Terminado por su fecha de fin; si el entrenador lo terminó antes, no hay fecha que mostrar.
  if (limites.etapa === 'finalizado')
    return a.fechaFin && a.fechaFin < aFechaISO(new Date()) ? `Finalizó el ${fechaDiaMes(a.fechaFin)}` : 'Finalizado'
  const semana = limites.total ? `Semana ${semanaActual} de ${limites.total}` : `Semana ${semanaActual}`
  return limites.etapa === 'pausado' ? `${semana} · Pausado` : semana
}

export function PortadaPrograma({
  asignacion: a,
  limites,
  semanaActual,
  avance,
}: {
  asignacion: AsignacionRutina
  limites: LimitesPrograma
  semanaActual: number
  avance: AvancePrograma
}) {
  const base = avance.total ?? avance.programadasHastaHoy
  const etiquetaAvance =
    avance.total !== null
      ? `${avance.cumplidas} de ${avance.total} sesiones`
      : `${avance.cumplidas} de ${avance.programadasHastaHoy} sesiones hasta hoy`
  return (
    <section aria-label={`Programa ${a.plantilla.nombre}`} className="relative isolate overflow-hidden rounded-[20px] bg-[#111] text-white">
      <FotoDeEntrenamiento
        categoria={categoriaDePortada(a)}
        fotoPropia={a.plantilla.foto}
        alt=""
        sizes="(min-width: 480px) 300px, 64vw"
        prioridad
        className="absolute inset-y-0 right-0 -z-10 w-[66%]"
      />
      {/* Degradado solo donde va el texto. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#111_34%,rgb(17_17_17/0.78)_52%,rgb(17_17_17/0)_80%)]" />
      <div className="flex min-h-[158px] w-[64%] flex-col justify-center px-4 py-4">
        <h2 className="text-[22px] leading-[1.08] font-bold tracking-[-0.02em] text-balance">{a.plantilla.nombre}</h2>
        {a.plantilla.descripcion && (
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-white/85">{a.plantilla.descripcion}</p>
        )}
        <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-medium">
          <CalendarDays aria-hidden className="size-4" strokeWidth={1.9} />
          {textoSemana(limites, semanaActual, a)}
        </p>
        {avance.fraccion !== null && base > 0 && (
          <div className="mt-2">
            <div
              role="progressbar"
              aria-label="Avance del programa"
              aria-valuemin={0}
              aria-valuemax={base}
              aria-valuenow={avance.cumplidas}
              aria-valuetext={etiquetaAvance}
              className="h-1.5 overflow-hidden rounded-full bg-white/25"
            >
              <div
                className="h-full rounded-full bg-[#4fae61] transition-[width] duration-500"
                style={{ width: `${avance.fraccion * 100}%` }}
              />
            </div>
            <p className="mt-1 text-[11.5px] text-white/75">{etiquetaAvance}</p>
          </div>
        )}
      </div>
    </section>
  )
}

// ── Selector y semanas ─────────────────────────────────────────────────────

export type VistaPrograma = 'semana' | 'detalle'

export function SelectorVista({ vista, alCambiar }: { vista: VistaPrograma; alCambiar: (v: VistaPrograma) => void }) {
  return (
    <div role="tablist" aria-label="Vista del programa" className="grid grid-cols-2 border-b border-linea">
      {(['semana', 'detalle'] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          id={`pestana-${v}`}
          aria-selected={vista === v}
          aria-controls={`panel-${v}`}
          onClick={() => alCambiar(v)}
          className={cn(
            '-mb-px h-11 border-b-2 text-[14.5px] font-medium transition-colors duration-200',
            vista === v ? 'border-marca-elegido font-semibold text-marca-elegido' : 'border-transparent text-tinta-suave',
          )}
        >
          {v === 'semana' ? 'Semana' : 'Detalle'}
        </button>
      ))}
    </div>
  )
}

export function NavegacionSemanas({
  lunes,
  numero,
  total,
  esActual,
  anterior,
  siguiente,
  alIr,
}: {
  lunes: FechaISO
  numero: number
  total: number | null
  esActual: boolean
  anterior: FechaISO | null
  siguiente: FechaISO | null
  alIr: (lunes: FechaISO) => void
}) {
  const domingo = aFechaISO(sumarDias(desdeFechaISO(lunes), 6))
  const boton = 'flex size-10 shrink-0 items-center justify-center rounded-full bg-tarjeta text-tinta disabled:opacity-35'
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={boton} disabled={!anterior} onClick={() => anterior && alIr(anterior)} aria-label="Semana anterior">
        <ChevronLeft aria-hidden className="size-5" strokeWidth={2.2} />
      </button>
      <p aria-live="polite" className="min-w-0 flex-1 text-center leading-tight">
        <span className="block text-[15px] font-semibold tabular-nums">
          {fechaCorta(lunes)} – {fechaCorta(domingo)}
        </span>
        <span className={cn('block text-[12.5px]', esActual ? 'font-medium text-activo' : 'text-tinta-suave')}>
          {numero < 1 ? 'Antes del programa' : total ? `Semana ${numero} de ${total}` : `Semana ${numero}`}
          {esActual && ' · Esta semana'}
        </span>
      </p>
      <button
        type="button"
        className={boton}
        disabled={!siguiente}
        onClick={() => siguiente && alIr(siguiente)}
        aria-label="Semana siguiente"
      >
        <ChevronRight aria-hidden className="size-5" strokeWidth={2.2} />
      </button>
    </div>
  )
}

// ── Filas de la semana ─────────────────────────────────────────────────────

/** Figura sentada con las piernas cruzadas, para los días de descanso. */
function IconoDescanso({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="4.6" r="2" />
      <path d="M9.6 8.4h4.8c.6 0 1 .4 1.1 1l.6 4.4" />
      <path d="M9.6 8.4c-.6 0-1 .4-1.1 1l-.6 4.4" />
      <path d="M9.4 8.6 9 13.6h6l-.4-5" />
      <path d="M7.9 13.8 6 15.2" />
      <path d="M16.1 13.8l1.9 1.4" />
      <path d="M4 17.4c0-1.2 1-2 2.2-2h11.6c1.2 0 2.2.8 2.2 2s-1 2-2.2 2H6.2c-1.2 0-2.2-.8-2.2-2Z" />
      <path d="M9 17.4h6" />
    </svg>
  )
}

const NOMBRES_DIA = (fecha: FechaISO) => nombreDiaCorto(desdeFechaISO(fecha))

function Etiqueta({ children, tono = 'neutro' }: { children: React.ReactNode; tono?: 'neutro' | 'activo' }) {
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap',
        tono === 'activo' ? 'bg-activo-suave text-activo' : 'bg-tarjeta-fuerte text-tinta-suave',
      )}
    >
      {children}
    </span>
  )
}

interface PropsFila {
  d: DiaDelPrograma
  asignacion: AsignacionRutina
  esHoy: boolean
  /** Adónde lleva tocar la fila; null = no se puede abrir. */
  alAbrir: (() => void) | null
  descripcion: string
}

export function FilaDia({ d, asignacion, esHoy, alAbrir, descripcion }: PropsFila) {
  const descanso = d.estado === 'descanso'
  const fuera = d.estado === 'fuera'
  const titulo = descanso ? 'Descanso' : fuera ? 'Fuera del programa' : (d.dia?.nombre ?? 'Entrenamiento')
  const plantilla = d.otraAsignacion?.plantilla ?? asignacion.plantilla

  const estado = (() => {
    switch (d.estado) {
      case 'completado':
        return (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-activo text-activo-texto">
            <Check aria-hidden className="size-4" strokeWidth={3} />
            <span className="sr-only">Completado</span>
          </span>
        )
      case 'en_curso':
        return <Etiqueta tono="activo">En curso</Etiqueta>
      case 'omitido':
        return <Etiqueta>No realizado</Etiqueta>
      case 'reprogramado':
        return <Etiqueta tono="activo">Hecho el {NOMBRES_DIA(d.sesion!.fecha).toLowerCase()}</Etiqueta>
      default:
        return null
    }
  })()

  const contenido = (
    <>
      <span className={cn('w-10 shrink-0 text-center leading-tight', esHoy ? 'text-activo' : '')}>
        <span className={cn('block text-[13px]', esHoy ? 'font-semibold' : 'text-tinta-suave')}>
          {esHoy ? 'Hoy' : NOMBRES_DIA(d.fecha)}
        </span>
        <span className="block text-[18px] font-semibold tabular-nums">{numeroDia(desdeFechaISO(d.fecha))}</span>
      </span>

      {descanso || fuera ? (
        <span
          aria-hidden
          className={cn(
            'flex h-[58px] w-[92px] shrink-0 items-center justify-center rounded-[10px]',
            descanso ? 'bg-activo-suave text-activo' : 'bg-tarjeta-fuerte text-tinta-tenue',
          )}
        >
          {descanso ? <IconoDescanso className="size-8" /> : <span className="text-[18px]">–</span>}
        </span>
      ) : d.dia?.categoria || plantilla.foto ? (
        <FotoDeEntrenamiento
          categoria={d.dia?.categoria ?? null}
          fotoPropia={plantilla.foto}
          alt=""
          sizes="92px"
          className="h-[58px] w-[92px] shrink-0 rounded-[10px]"
        />
      ) : (
        <span
          aria-hidden
          className="flex h-[58px] w-[92px] shrink-0 items-center justify-center rounded-[10px] bg-tarjeta-fuerte text-tinta-tenue"
        >
          <Dumbbell className="size-5 rotate-45" strokeWidth={1.6} />
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-[16px] leading-tight font-semibold', fuera && 'text-tinta-suave')}>{titulo}</span>
        <span className="mt-0.5 block truncate text-[13px] text-tinta-suave">{descripcion}</span>
      </span>
      {estado}
      {alAbrir && d.estado !== 'completado' && <ChevronRight aria-hidden className="size-5 shrink-0 text-tinta-suave" strokeWidth={2} />}
    </>
  )

  const clase = cn(
    'flex w-full items-center gap-3 rounded-[14px] border py-1.5 pr-3 pl-1.5 text-left',
    esHoy ? 'border-activo-borde' : 'border-linea',
    descanso || fuera ? 'bg-tarjeta/60' : 'bg-tarjeta',
  )

  return (
    <li aria-label={`${nombreDia(desdeFechaISO(d.fecha), 'long')} ${numeroDia(desdeFechaISO(d.fecha))}: ${titulo}`}>
      {alAbrir ? (
        <button type="button" onClick={alAbrir} className={cn(clase, 'transition-transform duration-200 active:scale-[0.99]')}>
          {contenido}
        </button>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
    </li>
  )
}
