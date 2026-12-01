import * as React from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumn,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  Minus,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router'
import type { Periodo } from '@/domain/progreso'
import { cn } from '@/lib/cn'
import { textoPorcentaje } from './formato'

export type Vista = 'fuerza' | 'constancia' | 'rendimiento'

export const PERIODOS: { valor: Periodo; etiqueta: string }[] = [
  { valor: '30d', etiqueta: 'Últimos 30 días' },
  { valor: '3m', etiqueta: 'Últimos 3 meses' },
  { valor: '6m', etiqueta: 'Últimos 6 meses' },
  { valor: '1a', etiqueta: 'Último año' },
  { valor: 'todo', etiqueta: 'Todo el historial' },
]

/** Selector compacto con la apariencia de una pastilla; por dentro, el selector nativo (cómodo en el celular). */
export function SelectorPastilla<T extends string>({
  etiqueta,
  valor,
  opciones,
  alCambiar,
  className,
}: {
  etiqueta: string
  valor: T
  opciones: readonly { valor: T; etiqueta: string }[]
  alCambiar: (v: T) => void
  className?: string
}) {
  return (
    <label className={cn('relative inline-flex h-9 items-center rounded-full border border-linea bg-superficie', className)}>
      <span className="sr-only">{etiqueta}</span>
      <select
        value={valor}
        onChange={(ev) => alCambiar(ev.currentTarget.value as T)}
        className="h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-8 pl-3.5 text-[14px] font-medium text-tinta outline-none focus-visible:ring-2 focus-visible:ring-tinta/40"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4" strokeWidth={2.25} />
    </label>
  )
}

/** Elegir el ejercicio de la gráfica: se lee como el subtítulo, con una flecha. */
export function SelectorEjercicio({
  valor,
  opciones,
  alCambiar,
  etiqueta = 'Ejercicio',
}: {
  valor: string
  opciones: readonly { valor: string; etiqueta: string }[]
  alCambiar: (v: string) => void
  etiqueta?: string
}) {
  return (
    <label className="relative -ml-1 inline-flex max-w-full items-center rounded-[8px]">
      <span className="sr-only">{etiqueta}</span>
      <select
        value={valor}
        onChange={(ev) => alCambiar(ev.currentTarget.value)}
        className="max-w-full cursor-pointer appearance-none truncate rounded-[8px] bg-transparent py-1 pr-6 pl-1 text-[14.5px] font-medium text-tinta outline-none focus-visible:ring-2 focus-visible:ring-tinta/40"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-1 size-4 text-tinta-suave" strokeWidth={2.25} />
    </label>
  )
}

const VISTAS: { valor: Vista; etiqueta: string; icono: typeof TrendingUp }[] = [
  { valor: 'fuerza', etiqueta: 'Fuerza', icono: TrendingUp },
  { valor: 'constancia', etiqueta: 'Constancia', icono: CalendarDays },
  { valor: 'rendimiento', etiqueta: 'Rendimiento', icono: ChartNoAxesColumn },
]

/** Fuerza | Constancia | Rendimiento: cambia el contenido sin salir de la pantalla. */
export function PestanasProgreso({ vista, alCambiar }: { vista: Vista; alCambiar: (v: Vista) => void }) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  return (
    <div role="tablist" aria-label="Categorías de progreso" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
      {VISTAS.map(({ valor, etiqueta, icono: Icono }, i) => {
        const activa = vista === valor
        return (
          <button
            key={valor}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`pestana-${valor}`}
            aria-selected={activa}
            aria-controls={`panel-${valor}`}
            tabIndex={activa ? 0 : -1}
            onClick={() => alCambiar(valor)}
            onKeyDown={(ev) => {
              const paso = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0
              if (!paso) return
              const siguiente = VISTAS[(i + paso + VISTAS.length) % VISTAS.length]!
              alCambiar(siguiente.valor)
              refs.current[(i + paso + VISTAS.length) % VISTAS.length]?.focus()
            }}
            className={cn(
              'flex h-10 shrink-0 grow items-center justify-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-200',
              activa ? 'bg-tinta text-tinta-invertida' : 'bg-tarjeta text-tinta',
            )}
          >
            <Icono aria-hidden className="size-[15px]" strokeWidth={2} />
            {etiqueta}
          </button>
        )
      })}
    </div>
  )
}

/** Pastilla de variación: verde si sube, neutra si baja o se mantiene. Nunca sin base válida. */
export function InsigniaVariacion({ porcentaje, className }: { porcentaje: number; className?: string }) {
  const sube = porcentaje > 0.05
  const baja = porcentaje < -0.05
  const Icono = sube ? ArrowUpRight : baja ? ArrowDownRight : Minus
  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold tabular-nums',
        sube ? 'bg-activo-suave text-activo' : 'bg-tarjeta text-tinta-suave',
        className,
      )}
    >
      <Icono aria-hidden className="size-3.5" strokeWidth={2.5} />
      <span className="sr-only">{sube ? 'Subió' : baja ? 'Bajó' : 'Se mantuvo'} </span>
      {textoPorcentaje(sube || baja ? porcentaje : 0)}
    </span>
  )
}

/** Tarjeta de un indicador: ícono, valor y qué es. Sin dato válido, lo dice en vez de inventar un número. */
export function Indicador({
  icono: Icono,
  valor,
  etiqueta,
  sinDato,
}: {
  icono: typeof TrendingUp
  valor: string | null
  etiqueta: string
  sinDato?: string
}) {
  const tamano = !valor ? '' : valor.length <= 5 ? 'text-[25px]' : valor.length <= 7 ? 'text-[21px]' : 'text-[17px]'
  return (
    <div className="flex min-w-0 flex-col rounded-[16px] bg-tarjeta px-2.5 pt-3 pb-2.5">
      <Icono aria-hidden className="size-5 text-activo" strokeWidth={2} />
      {valor ? (
        <p className={cn('mt-2 truncate leading-none font-bold tracking-[-0.02em] tabular-nums', tamano)}>{valor}</p>
      ) : (
        <p className="mt-2 text-[13px] leading-tight font-medium text-tinta-suave">{sinDato ?? 'Sin datos todavía'}</p>
      )}
      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-tight text-tinta-suave">{etiqueta}</p>
    </div>
  )
}

/** Tarjeta de la gráfica principal. */
export function TarjetaGrafica({
  titulo,
  subtitulo,
  insignia,
  children,
  idTitulo,
}: {
  titulo: string
  subtitulo?: React.ReactNode
  insignia?: React.ReactNode
  children: React.ReactNode
  idTitulo: string
}) {
  return (
    <section aria-labelledby={idTitulo} className="rounded-[20px] border border-linea bg-superficie px-3.5 pt-4 pb-3">
      <div className="flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 id={idTitulo} className="text-[18px] leading-tight font-bold tracking-[-0.01em]">
            {titulo}
          </h2>
          {subtitulo && <div className="mt-0.5 text-[14.5px] font-medium text-tinta-suave">{subtitulo}</div>}
        </div>
        {insignia}
      </div>
      <div className="mt-1">{children}</div>
    </section>
  )
}

/** Aviso breve dentro de una tarjeta, en lugar de una gráfica sin datos suficientes. */
export function SinDatosGrafica({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: React.ReactNode }) {
  return (
    <div className="flex min-h-[150px] flex-col items-center justify-center px-4 py-6 text-center">
      <p className="text-[15px] font-semibold">{titulo}</p>
      {texto && <p className="mt-1 max-w-[280px] text-[13.5px] leading-snug text-tinta-suave">{texto}</p>}
      {accion && <div className="mt-3">{accion}</div>}
    </div>
  )
}

/** Primer uso: todavía no hay entrenamientos registrados. */
export function EstadoInicialProgreso() {
  return (
    <section className="flex flex-col items-center rounded-[20px] bg-tarjeta px-6 py-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-activo-suave text-activo">
        <ChartNoAxesColumnIncreasing aria-hidden className="size-6" strokeWidth={2} />
      </span>
      <h2 className="mt-4 text-[18px] leading-snug font-semibold tracking-[-0.01em]">Tu evolución empieza con cada entrenamiento</h2>
      <p className="mt-1.5 max-w-[290px] text-[14.5px] leading-snug text-tinta-suave">
        Cuando registres más sesiones, vas a poder comparar tus resultados acá.
      </p>
      <Link
        to="/cliente"
        className="mt-5 inline-flex h-11 items-center rounded-full bg-accion px-5 text-[15px] font-semibold text-accion-texto"
      >
        Ir a mi entrenamiento
      </Link>
    </section>
  )
}

/** Botón de texto chico, para acciones secundarias dentro de las tarjetas. */
export function BotonTexto({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-10 rounded-full border border-linea-fuerte px-4 text-[14px] font-medium">
      {children}
    </button>
  )
}

/** Pastilla verde para un dato destacado (por ejemplo, el cumplimiento). */
export function InsigniaNeutra({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-activo-suave px-2.5 text-[13px] font-semibold text-activo tabular-nums">
      {children}
    </span>
  )
}
