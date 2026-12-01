import * as React from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { LIMITES, type EjercicioSesion, type SerieSesion } from '@/domain/sesion-activa'
import { cn } from '@/lib/cn'

export type EstadoFila = 'pendiente' | 'en_curso' | 'completada'

interface Props {
  ejercicio: EjercicioSesion
  serie: SerieSesion
  estado: EstadoFila
  bloqueada: boolean
  alCambiar: (campo: 'cantidad' | 'carga', valor: number | null) => void
  alConfirmar: () => void
  alDesmarcar: () => void
}

const ETIQUETA: Record<EstadoFila, string> = { pendiente: 'Pendiente', en_curso: 'En curso', completada: 'Completada' }

/**
 * Una serie: número y estado, repeticiones (o segundos) con − y +, carga y el
 * botón para confirmarla. Una serie completada se puede corregir: los
 * valores siguen editables y el tilde la vuelve a dejar pendiente.
 */
export function FilaSerie({ ejercicio: e, serie: s, estado, bloqueada, alCambiar, alConfirmar, alDesmarcar }: Props) {
  const porTiempo = e.medida === 'tiempo'
  const paso = porTiempo ? 5 : 1
  const unidad = e.unidadCarga
  const nombreCantidad = porTiempo ? 'Segundos' : 'Repeticiones'

  return (
    <li
      aria-label={`Serie ${s.numero}, ${ETIQUETA[estado].toLowerCase()}`}
      data-estado={estado}
      className={cn(
        'flex min-h-[54px] items-center gap-2 rounded-[14px] border pr-1.5 pl-3 transition-colors duration-200',
        estado === 'en_curso' ? 'border-activo-borde bg-activo-suave' : 'border-transparent bg-tarjeta',
      )}
    >
      <div className="w-[74px] shrink-0">
        <p className="text-[15px] leading-tight font-semibold">Serie {s.numero}</p>
        <p className={cn('mt-0.5 flex items-center gap-1 text-[11.5px]', estado === 'pendiente' ? 'text-tinta-tenue' : 'text-activo')}>
          <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', estado === 'pendiente' ? 'bg-tinta-tenue' : 'bg-activo')} />
          {ETIQUETA[estado]}
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center gap-1">
        <BotonPaso
          etiqueta={`Restar ${porTiempo ? '5 segundos' : 'una repetición'} a la serie ${s.numero}`}
          disabled={bloqueada || s.cantidad <= 0}
          onClick={() => alCambiar('cantidad', Math.max(0, s.cantidad - paso))}
        >
          <Minus aria-hidden className="size-4" strokeWidth={2} />
        </BotonPaso>
        <CampoNumero
          etiqueta={`${nombreCantidad} de la serie ${s.numero}${e.porLado ? ', por lado' : ''}`}
          valor={s.cantidad}
          decimales={false}
          max={LIMITES.cantidadMax}
          sufijo={porTiempo ? 's' : null}
          disabled={bloqueada}
          alCambiar={(v) => alCambiar('cantidad', v ?? 0)}
          className="w-[40px] text-[19px] font-semibold"
        />
        <BotonPaso
          etiqueta={`Sumar ${porTiempo ? '5 segundos' : 'una repetición'} a la serie ${s.numero}`}
          disabled={bloqueada || s.cantidad >= LIMITES.cantidadMax}
          onClick={() => alCambiar('cantidad', s.cantidad + paso)}
        >
          <Plus aria-hidden className="size-4" strokeWidth={2} />
        </BotonPaso>
      </div>

      <div className="flex w-[72px] shrink-0 justify-end">
        {e.conPeso ? (
          <CampoNumero
            etiqueta={`Carga de la serie ${s.numero} en ${unidad}`}
            valor={s.carga}
            decimales
            max={LIMITES.cargaMax}
            sufijo={unidad}
            disabled={bloqueada}
            alCambiar={(v) => alCambiar('carga', v)}
            className="w-[44px] text-right text-[16px] font-medium"
          />
        ) : (
          <span className="text-[13px] text-tinta-tenue">Sin peso</span>
        )}
      </div>

      {estado === 'completada' ? (
        <button
          type="button"
          onClick={alDesmarcar}
          disabled={bloqueada}
          aria-label={`Serie ${s.numero} completada. Volver a dejarla pendiente`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
        >
          <span className="flex size-[30px] items-center justify-center rounded-full bg-activo text-activo-texto">
            <Check aria-hidden className="size-4" strokeWidth={2.75} />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={alConfirmar}
          disabled={bloqueada}
          aria-label={`Confirmar serie ${s.numero}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
        >
          {estado === 'en_curso' ? (
            <span className="flex size-[34px] items-center justify-center rounded-full bg-accion text-accion-texto">
              <Check aria-hidden className="size-[18px]" strokeWidth={2.5} />
            </span>
          ) : (
            <span aria-hidden className="size-[26px] rounded-full border-[1.5px] border-linea-fuerte" />
          )}
        </button>
      )}
    </li>
  )
}

function BotonPaso({ etiqueta, disabled, onClick, children }: { etiqueta: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tarjeta-fuerte text-tinta transition-colors active:bg-linea-fuerte disabled:opacity-35"
    >
      {children}
    </button>
  )
}

export interface CampoProps {
  etiqueta: string
  valor: number | null
  decimales: boolean
  max: number
  sufijo: string | null
  disabled: boolean
  alCambiar: (v: number | null) => void
  className?: string
}

const formato = (v: number | null) => (v === null ? '' : String(v).replace('.', ','))

/**
 * Número editable con el teclado numérico del celular. Mientras se escribe
 * se guarda; al salir, queda el valor normalizado. Al enfocarlo se acomoda
 * en el centro para que el teclado no lo tape.
 */
export function CampoNumero({ etiqueta, valor, decimales, max, sufijo, disabled, alCambiar, className }: CampoProps) {
  const [texto, setTexto] = React.useState(formato(valor))
  const enfocado = React.useRef(false)

  React.useEffect(() => {
    if (!enfocado.current) setTexto(formato(valor))
  }, [valor])

  const interpretar = (t: string): number | null | undefined => {
    const limpio = t.trim().replace(',', '.')
    if (limpio === '') return null
    const n = Number(limpio)
    if (!Number.isFinite(n) || n < 0) return undefined
    return Math.min(max, decimales ? n : Math.round(n))
  }

  return (
    <label className="flex items-baseline justify-center gap-0.5">
      <span className="sr-only">{etiqueta}</span>
      <input
        data-campo-grande
        type="text"
        inputMode={decimales ? 'decimal' : 'numeric'}
        autoComplete="off"
        enterKeyHint="done"
        disabled={disabled}
        value={texto}
        placeholder="–"
        onFocus={(ev) => {
          enfocado.current = true
          const el = ev.currentTarget
          el.select()
          // Espera a que el teclado termine de abrir.
          setTimeout(() => el.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 300)
        }}
        onChange={(ev) => {
          const t = ev.currentTarget.value
          if (!/^[\d.,]*$/.test(t) || (!decimales && /[.,]/.test(t))) return
          setTexto(t)
          const v = interpretar(t)
          if (v !== undefined && t.trim() !== '') alCambiar(v)
        }}
        onBlur={() => {
          enfocado.current = false
          const v = interpretar(texto)
          if (v === undefined) {
            setTexto(formato(valor))
            return
          }
          if (v !== valor) alCambiar(v)
          setTexto(formato(v === null && !decimales ? 0 : v))
        }}
        onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
        className={cn('min-w-0 bg-transparent text-center tabular-nums outline-none placeholder:text-tinta-tenue disabled:opacity-60', className)}
      />
      {sufijo && <span className="text-[13px] text-tinta-suave">{sufijo}</span>}
    </label>
  )
}
