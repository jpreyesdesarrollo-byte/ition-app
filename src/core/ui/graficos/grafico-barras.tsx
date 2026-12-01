import * as React from 'react'
import { cn } from '@/lib/cn'
import { dominioRedondo, useAncho } from './escalas'

export interface BarraGrafico {
  /** Texto del eje («9 nov», «ago»). */
  eje: string
  valor: number
  /** Referencia detrás de la barra (por ejemplo, lo programado). */
  referencia?: number
  /** Detalle al elegirla («3 de 4 · semana del 9 nov»). */
  detalle: string
}

interface Props {
  barras: BarraGrafico[]
  formatoValor: (v: number) => string
  /** Marcas del eje vertical; por defecto, como los valores. */
  formatoEje?: (v: number) => string
  etiqueta: string
  /** Leyenda cuando hay referencia: [nombre de la barra, nombre de la referencia]. */
  leyenda?: [string, string]
  alto?: number
  className?: string
}

const MARGEN = { arriba: 44, derecha: 8, abajo: 26 }
const ANCHO_EJE_Y = 44

/**
 * Columnas de una serie (con una referencia opcional detrás, en gris).
 * Máximo 24 px de ancho, punta redondeada de 4 px y base recta. Tocar una
 * columna muestra su detalle; con el teclado, las flechas.
 */
export function GraficoBarras({ barras, formatoValor, formatoEje = formatoValor, etiqueta, leyenda, alto = 200, className }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const [elegida, setElegida] = React.useState(barras.length - 1)
  const indice = Math.min(Math.max(0, elegida), barras.length - 1)

  const x0 = ANCHO_EJE_Y
  const x1 = Math.max(x0 + 40, ancho - MARGEN.derecha)
  const y0 = MARGEN.arriba
  const y1 = alto - MARGEN.abajo
  const maximo = Math.max(0, ...barras.map((b) => Math.max(b.valor, b.referencia ?? 0)))
  const dom = dominioRedondo(0, maximo, true, 3)
  const py = (v: number) => y1 - (v / dom.max) * (y1 - y0)

  const franja = (x1 - x0) / Math.max(1, barras.length)
  const grosor = Math.min(24, Math.max(4, franja - 4))
  const centro = (i: number) => x0 + franja * i + franja / 2
  // Etiquetas del eje: las que entran sin pisarse.
  const cadaCuantas = Math.max(1, Math.ceil(46 / franja))

  const columna = (cx: number, valor: number) => {
    const alta = y1 - py(valor)
    if (alta <= 0) return ''
    const r = Math.min(4, alta, grosor / 2)
    const izq = cx - grosor / 2
    const der = cx + grosor / 2
    const tope = y1 - alta
    return `M${izq},${y1} L${izq},${tope + r} Q${izq},${tope} ${izq + r},${tope} L${der - r},${tope} Q${der},${tope} ${der},${tope + r} L${der},${y1} Z`
  }

  const actual = barras[indice]
  const cx = centro(indice)
  const izqTooltip = Math.min(Math.max(cx, 60), ancho - 60)
  const topeElegida = actual ? py(Math.max(actual.valor, actual.referencia ?? 0)) : y1

  return (
    <div ref={ref} className={cn('relative w-full select-none', className)}>
      <div
        role="group"
        tabIndex={0}
        aria-label={`${etiqueta}. Usá las flechas para recorrer los valores.`}
        onKeyDown={(ev) => {
          if (ev.key === 'ArrowLeft') setElegida((i) => Math.max(0, i - 1))
          else if (ev.key === 'ArrowRight') setElegida((i) => Math.min(barras.length - 1, i + 1))
          else return
          ev.preventDefault()
        }}
        className="rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-tinta/40"
      >
        <svg
          width={ancho}
          height={alto}
          viewBox={`0 0 ${ancho} ${alto}`}
          aria-hidden
          className="block touch-pan-y"
          onPointerDown={(ev) => {
            const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left
            setElegida(Math.min(barras.length - 1, Math.max(0, Math.floor((x - x0) / franja))))
          }}
          onPointerMove={(ev) => {
            if (ev.pointerType !== 'mouse' && !ev.buttons) return
            const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left
            setElegida(Math.min(barras.length - 1, Math.max(0, Math.floor((x - x0) / franja))))
          }}
        >
          {dom.marcas.map((v) => (
            <g key={v}>
              <line x1={x0} x2={x1} y1={py(v)} y2={py(v)} stroke="var(--linea)" strokeWidth={1} />
              <text x={x0 - 8} y={py(v)} dy="0.35em" textAnchor="end" className="fill-tinta-suave text-[11.5px] tabular-nums">
                {formatoEje(v)}
              </text>
            </g>
          ))}

          {barras.map((b, i) => (
            <g key={i} opacity={i === indice ? 1 : 0.82}>
              {b.referencia !== undefined && <path d={columna(centro(i), b.referencia)} fill="var(--tarjeta-fuerte)" />}
              <path d={columna(centro(i), b.valor)} fill="var(--grafico)" />
              {i % cadaCuantas === (barras.length - 1) % cadaCuantas && (
                <text
                  x={centro(i)}
                  y={alto - 6}
                  textAnchor="middle"
                  className={cn('text-[11px]', i === indice ? 'fill-tinta font-semibold' : 'fill-tinta-suave')}
                >
                  {b.eje}
                </text>
              )}
            </g>
          ))}
          {actual && (
            <line x1={cx - grosor / 2 - 2} x2={cx + grosor / 2 + 2} y1={y1 + 0.5} y2={y1 + 0.5} stroke="var(--tinta)" strokeWidth={2} />
          )}
        </svg>

        {actual && (
          <div className="pointer-events-none absolute -translate-x-1/2" style={{ left: izqTooltip, top: Math.max(0, topeElegida - 42) }}>
            <span className="block rounded-[8px] bg-tinta px-2 py-1 text-center leading-none whitespace-nowrap text-tinta-invertida shadow-sm">
              <span className="block text-[13px] font-semibold tabular-nums">{formatoValor(actual.valor)}</span>
              <span className="mt-0.5 block text-[10.5px] opacity-75">{actual.detalle}</span>
            </span>
          </div>
        )}
      </div>

      {leyenda && (
        <div className="mt-1 flex items-center gap-4 pl-[44px] text-[12px] text-tinta-suave">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[3px] bg-grafico" />
            {leyenda[0]}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[3px] bg-tarjeta-fuerte" />
            {leyenda[1]}
          </span>
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {actual ? `${actual.detalle}: ${formatoValor(actual.valor)}` : ''}
      </p>
      {/* La tabla va dentro de un contenedor oculto: una tabla con sr-only igual ensancha la página. */}
      <div className="sr-only">
        <table>
          <caption>{etiqueta}</caption>
          <tbody>
            {barras.map((b, i) => (
              <tr key={i}>
                <td>{b.detalle}</td>
                <td>{formatoValor(b.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
