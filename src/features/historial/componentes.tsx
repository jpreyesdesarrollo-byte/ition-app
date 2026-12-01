import type * as React from 'react'
import { Check, ChevronDown, ChevronRight, Clock, Dumbbell, type LucideIcon } from 'lucide-react'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import type { EntradaHistorial } from '@/domain/historial'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { textoNumero } from '@/features/progreso/formato'
import { desdeFechaISO, mesCorto, mesYAnio, nombreDia, nombreDiaCorto, numeroDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'
import { cn } from '@/lib/cn'

/*
 * Piezas de Historial. Muestran lo que se registró y nada más: si falta un
 * dato (por ejemplo, la duración), lo dicen en lugar de completarlo.
 */

/** Tiempo entrenado: «45 min», «12 h 30 min». */
export function textoTiempo(ms: number): string {
  const minutos = Math.round(ms / 60_000)
  if (minutos < 60) return `${minutos} min`
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return m === 0 ? `${textoNumero(h, 0)} h` : `${textoNumero(h, 0)} h ${m} min`
}

// ── Métricas ───────────────────────────────────────────────────────────────

/** Métrica del encabezado: el ícono a la izquierda, el valor grande y qué es. */
export function MetricaHistorial({
  icono: Icono,
  valor,
  etiqueta,
  claseIcono,
}: {
  icono: LucideIcon
  valor: string | null
  etiqueta: string
  claseIcono?: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-[16px] bg-tarjeta px-3.5 py-3.5">
      <Icono aria-hidden className={cn('size-8 shrink-0 text-tinta', claseIcono)} strokeWidth={1.6} />
      <div className="min-w-0">
        {valor ? (
          <p className={cn('leading-none font-bold tracking-[-0.025em] tabular-nums', valor.length <= 5 ? 'text-[26px]' : 'text-[19px]')}>
            {valor}
          </p>
        ) : (
          <p className="text-[14px] leading-tight font-medium text-tinta-suave">Sin datos</p>
        )}
        <p className="mt-1 text-[12.5px] leading-tight text-tinta-suave">{etiqueta}</p>
      </div>
    </div>
  )
}

// ── Filtros ────────────────────────────────────────────────────────────────

/**
 * Filtro con ícono: se ve como una pastilla; por dentro es el selector
 * nativo, cómodo en el celular. El texto visible es la opción elegida.
 */
export function FiltroHistorial<T extends string>({
  icono: Icono,
  etiqueta,
  valor,
  opciones,
  alCambiar,
  className,
}: {
  icono: LucideIcon
  className?: string
  etiqueta: string
  valor: T
  opciones: readonly { valor: T; etiqueta: string }[]
  alCambiar: (v: T) => void
}) {
  const elegida = opciones.find((o) => o.valor === valor)?.etiqueta ?? ''
  return (
    <label
      className={cn(
        'relative flex h-11 min-w-0 items-center gap-[5px] rounded-[14px] bg-tarjeta pr-6 pl-2.5 focus-within:ring-2 focus-within:ring-tinta/40',
        className,
      )}
    >
      <Icono aria-hidden className="size-4 shrink-0 text-tinta" strokeWidth={1.9} />
      <span aria-hidden className="truncate text-[13px] font-medium">
        {elegida}
      </span>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-3.5" strokeWidth={2.5} />
      <select
        aria-label={etiqueta}
        value={valor}
        onChange={(ev) => alCambiar(ev.currentTarget.value as T)}
        className="absolute inset-0 cursor-pointer appearance-none rounded-[14px] opacity-0"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
    </label>
  )
}

// ── Lista ──────────────────────────────────────────────────────────────────

/** Encabezado de un mes: «Noviembre 2026». */
export function EncabezadoMes({ mes, id }: { mes: string; id: string }) {
  return (
    <h2 id={id} className="pt-2 pb-1 text-[20px] font-bold tracking-[-0.02em]">
      {mesYAnio(`${mes}-01`)}
    </h2>
  )
}

interface PropsFila {
  entrada: EntradaHistorial
  /** Para la foto: la categoría del día y la foto del programa, si todavía se conocen. */
  categoria: CategoriaEntrenamiento | null
  fotoPropia: string | null
  alAbrir: () => void
}

/** Un entrenamiento hecho: el día en que se hizo, la foto, la rutina, su programa, cuánto duró y cuántos ejercicios. */
export function FilaHistorial({ entrada: e, categoria, fotoPropia, alAbrir }: PropsFila) {
  const fecha = desdeFechaISO(e.fechaReal)
  const mes = mesCorto(e.fechaReal).toLowerCase()
  const duracion = e.duracionMs === null ? null : textoTiempo(e.duracionMs)
  const ejercicios = e.ejercicios === 1 ? '1 ejercicio' : `${e.ejercicios} ejercicios`
  const etiqueta = [
    `${conMayuscula(nombreDia(fecha))} ${numeroDia(fecha)} ${mes}`,
    e.sesion.rutina,
    `programa ${e.programa}`,
    duracion ?? 'duración sin registrar',
    ejercicios,
    'completado',
  ].join(', ')

  return (
    <li>
      <button
        type="button"
        onClick={alAbrir}
        aria-label={etiqueta}
        className="flex w-full items-center gap-1.5 rounded-[16px] bg-tarjeta py-2.5 pr-2 pl-1.5 text-left transition-transform duration-200 active:scale-[0.99]"
      >
        <span aria-hidden className="flex w-8 shrink-0 flex-col items-center leading-none">
          <span className="text-[12px]">{nombreDiaCorto(fecha)}</span>
          <span className="mt-1 text-[18px] font-bold tracking-[-0.02em] tabular-nums">{numeroDia(fecha)}</span>
          <span className="mt-1 text-[12px]">{mes}</span>
        </span>

        <Miniatura categoria={categoria} fotoPropia={fotoPropia} />

        <span aria-hidden className="ml-1 min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] leading-tight font-semibold tracking-[-0.01em]">{e.sesion.rutina}</span>
          <span className="mt-0.5 block truncate text-[12px] text-tinta-suave">{e.programa}</span>
          <span className="mt-1 flex items-start gap-[3px] text-[12px] leading-snug text-tinta-suave">
            <Clock className="mt-[2px] size-3 shrink-0" strokeWidth={2} />
            <span>
              {duracion ?? 'Sin duración'} · {ejercicios}
            </span>
          </span>
        </span>

        <span
          aria-hidden
          className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-activo-suave px-[5px] py-1 text-[10.5px] font-medium text-hecho"
        >
          <Check className="size-2.5" strokeWidth={3} />
          Completado
        </span>
        <ChevronRight aria-hidden className="-ml-0.5 size-[15px] shrink-0 text-tinta-suave" strokeWidth={2.2} />
      </button>
    </li>
  )
}

function Miniatura({ categoria, fotoPropia }: { categoria: CategoriaEntrenamiento | null; fotoPropia: string | null }): React.ReactNode {
  if (categoria || fotoPropia) {
    return (
      <FotoDeEntrenamiento
        categoria={categoria}
        fotoPropia={fotoPropia}
        alt=""
        sizes="52px"
        className="h-11 w-[52px] shrink-0 rounded-[10px]"
      />
    )
  }
  return (
    <span aria-hidden className="flex h-11 w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-tarjeta-fuerte text-tinta-suave">
      <Dumbbell className="size-5 rotate-45" strokeWidth={1.75} />
    </span>
  )
}
