import type * as React from 'react'
import { ChevronDown, ChevronRight, Dumbbell } from 'lucide-react'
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

// ── Cifras ─────────────────────────────────────────────────────────────────

/** Cifra de vidrio sobre la foto: el valor en Jost y qué es. Sin dato, «—». */
export function CifraVidrio({ valor, etiqueta }: { valor: string | null; etiqueta: string }) {
  return (
    <div className="min-w-0 rounded-[16px] border border-white/25 bg-white/12 px-2.5 py-3 backdrop-blur-md">
      <p className={cn('flex h-[26px] items-center font-display leading-none font-light whitespace-nowrap tabular-nums', (valor ?? '').length > 7 ? 'text-[17px]' : 'text-[26px]')}>
        {valor ?? '—'}
      </p>
      <p className="mt-1.5 truncate text-[11.5px] text-white/85">{etiqueta}</p>
    </div>
  )
}

// ── Filtros ────────────────────────────────────────────────────────────────

/**
 * Filtro en pastilla blanca con borde (lienzo H1); por dentro es el selector
 * nativo, cómodo en el celular. El texto visible es la opción elegida.
 */
export function FiltroHistorial<T extends string>({
  etiqueta,
  valor,
  opciones,
  alCambiar,
  className,
}: {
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
        'relative flex h-10 min-w-0 items-center rounded-full border border-linea bg-superficie pr-8 pl-3.5 focus-within:ring-2 focus-within:ring-marca-elegido/40',
        className,
      )}
    >
      <span aria-hidden className="truncate text-[13.5px]">
        {elegida}
      </span>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-3.5" strokeWidth={2.25} />
      <select
        aria-label={etiqueta}
        value={valor}
        onChange={(ev) => alCambiar(ev.currentTarget.value as T)}
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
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

/** Encabezado de un mes: «Noviembre» (con el año si no es el actual) y, a la derecha, cuántos y cuánto tiempo. */
export function EncabezadoMes({ mes, id, entradas, anioActual }: { mes: string; id: string; entradas: readonly EntradaHistorial[]; anioActual: number }) {
  const nombre = mesYAnio(`${mes}-01`)
  const tiempo = entradas.reduce((t, e) => t + (e.duracionMs ?? 0), 0)
  const cuantos = entradas.length === 1 ? '1 entrenamiento' : `${entradas.length} entrenamientos`
  return (
    <div className="flex items-baseline justify-between gap-3 pt-2 pb-1">
      <h2 id={id} className="font-display text-[24px] leading-tight font-normal">
        {Number(mes.slice(0, 4)) === anioActual ? nombre.replace(/ \d{4}$/, '') : nombre}
      </h2>
      <p className="shrink-0 text-[13px] text-tinta-suave">{tiempo > 0 ? `${cuantos} · ${textoTiempo(tiempo)}` : cuantos}</p>
    </div>
  )
}

interface PropsFila {
  entrada: EntradaHistorial
  /** Para la foto: la categoría del día y la foto del programa, si todavía se conocen. */
  categoria: CategoriaEntrenamiento | null
  fotoPropia: string | null
  alAbrir: () => void
}

/** Un entrenamiento hecho: el día grande, la foto, la rutina y «Programa · 48 min · 6 ejercicios». */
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
      <button type="button" onClick={alAbrir} aria-label={etiqueta} className="flex w-full items-center gap-3 py-2.5 text-left active:opacity-70">
        <span aria-hidden className="flex w-10 shrink-0 flex-col items-center leading-none">
          <span className="text-[11.5px] text-tinta-tenue">{nombreDiaCorto(fecha)}</span>
          <span className="mt-1 font-display text-[26px] font-light tabular-nums">{numeroDia(fecha)}</span>
        </span>
        <Miniatura categoria={categoria} fotoPropia={fotoPropia} />
        <span aria-hidden className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-medium">{e.sesion.rutina}</span>
          <span className="mt-0.5 block truncate text-[13px] text-tinta-suave">
            {e.programa} · {duracion ?? 'sin duración'} · {ejercicios}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" strokeWidth={2} />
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
        sizes="56px"
        className="size-14 shrink-0 rounded-[12px]"
      />
    )
  }
  return (
    <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-[12px] bg-fondo text-tinta-suave">
      <Dumbbell className="size-5 rotate-45" strokeWidth={1.75} />
    </span>
  )
}
