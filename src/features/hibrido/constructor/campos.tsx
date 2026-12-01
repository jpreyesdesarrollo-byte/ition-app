import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Campos compactos del constructor (escritorio): etiqueta arriba, unidad a la derecha. */

const BASE = 'h-10 w-full rounded-[10px] border border-linea-fuerte bg-superficie px-3 text-[14.5px] outline-none transition-colors focus:border-tinta'

export function CampoTexto({
  etiqueta,
  valor,
  alCambiar,
  placeholder,
  className,
  max = 120,
  oculta,
}: {
  etiqueta: string
  valor: string
  alCambiar: (v: string) => void
  placeholder?: string
  className?: string
  max?: number
  /** La etiqueta solo para lectores de pantalla. */
  oculta?: boolean
}) {
  const id = React.useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1 block text-[12.5px] font-medium text-tinta-suave', oculta && 'sr-only')}>
        {etiqueta}
      </label>
      <input id={id} type="text" value={valor} maxLength={max} placeholder={placeholder} onChange={(ev) => alCambiar(ev.currentTarget.value)} className={BASE} />
    </div>
  )
}

export function CampoArea({ etiqueta, valor, alCambiar, placeholder, className }: { etiqueta: string; valor: string; alCambiar: (v: string) => void; placeholder?: string; className?: string }) {
  const id = React.useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[12.5px] font-medium text-tinta-suave">
        {etiqueta}
      </label>
      <textarea
        id={id}
        value={valor}
        rows={2}
        maxLength={2000}
        placeholder={placeholder}
        onChange={(ev) => alCambiar(ev.currentTarget.value)}
        className={cn(BASE, 'h-auto resize-y py-2 leading-snug')}
      />
    </div>
  )
}

/**
 * Número entero (o con decimales) con su unidad. Vacío = sin dato (null):
 * nunca se completa un valor que el entrenador no puso.
 */
export function CampoNumeroCompacto({
  etiqueta,
  valor,
  alCambiar,
  unidad,
  decimales = false,
  min = 0,
  max = 100_000,
  className,
  invalido,
}: {
  etiqueta: string
  valor: number | null | undefined
  alCambiar: (v: number | null) => void
  unidad?: string
  decimales?: boolean
  min?: number
  max?: number
  className?: string
  invalido?: boolean
}) {
  const id = React.useId()
  // Mientras se escribe se muestra el texto tal cual; al salir, el valor guardado.
  const [editando, setEditando] = React.useState<string | null>(null)
  const texto = editando ?? (valor == null ? '' : String(valor))
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[12.5px] font-medium whitespace-nowrap text-tinta-suave">
        {etiqueta}
      </label>
      <div className={cn('flex h-10 items-center rounded-[10px] border bg-superficie pr-2.5 focus-within:border-tinta', invalido ? 'border-peligro' : 'border-linea-fuerte')}>
        <input
          id={id}
          type="text"
          inputMode={decimales ? 'decimal' : 'numeric'}
          value={texto}
          aria-invalid={invalido || undefined}
          onFocus={() => setEditando(texto)}
          onBlur={() => setEditando(null)}
          onChange={(ev) => {
            const t = ev.currentTarget.value.replace(',', '.')
            if (!(decimales ? /^\d*\.?\d*$/ : /^\d*$/).test(t)) return
            setEditando(t)
            if (t === '' || t === '.') return alCambiar(null)
            const v = Number(t)
            if (Number.isFinite(v)) alCambiar(Math.min(max, Math.max(min, v)))
          }}
          className="h-full w-full min-w-0 bg-transparent px-3 text-[14.5px] tabular-nums outline-none"
        />
        {unidad && <span className="shrink-0 text-[12.5px] text-tinta-tenue">{unidad}</span>}
      </div>
    </div>
  )
}

export function Selector<T extends string>({
  etiqueta,
  valor,
  opciones,
  alCambiar,
  className,
  oculta,
}: {
  etiqueta: string
  valor: T
  opciones: readonly { valor: T; texto: string }[]
  alCambiar: (v: T) => void
  className?: string
  oculta?: boolean
}) {
  const id = React.useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1 block text-[12.5px] font-medium text-tinta-suave', oculta && 'sr-only')}>
        {etiqueta}
      </label>
      <div className="relative">
        <select id={id} value={valor} onChange={(ev) => alCambiar(ev.currentTarget.value as T)} className={cn(BASE, 'appearance-none pr-8')}>
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-tinta-suave" strokeWidth={1.8} />
      </div>
    </div>
  )
}

export function Casilla({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: boolean; alCambiar: (v: boolean) => void }) {
  return (
    <label className="flex h-10 cursor-pointer items-center gap-2 text-[14px]">
      <input type="checkbox" checked={valor} onChange={(ev) => alCambiar(ev.currentTarget.checked)} className="size-4 accent-[var(--tinta)]" />
      {etiqueta}
    </label>
  )
}

/** Botón de ícono para acciones de fila (subir, bajar, duplicar, quitar). */
export function BotonIcono({ etiqueta, onClick, disabled, children, peligro }: { etiqueta: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; peligro?: boolean }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-[8px] text-tinta-suave transition-colors hover:bg-tarjeta hover:text-tinta disabled:pointer-events-none disabled:opacity-30',
        peligro && 'hover:text-peligro',
      )}
    >
      {children}
    </button>
  )
}
