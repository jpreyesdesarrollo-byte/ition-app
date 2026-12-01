import * as React from 'react'
import { cn } from '@/lib/cn'
import { dominioRedondo, useAncho } from './escalas'

export interface PuntoLinea {
  /** Momento del punto (ms): el eje horizontal es de tiempo real. */
  x: number
  y: number
  /** Texto de la fecha para el detalle y la tabla («24 may»). */
  fecha: string
}

interface Props {
  puntos: PuntoLinea[]
  /** «65 kg». */
  formatoValor: (v: number) => string
  /** Etiqueta del eje horizontal («24 may»). */
  formatoEje: (x: number) => string
  /** Nombre de la gráfica para lectores de pantalla. */
  etiqueta: string
  alto?: number
  className?: string
}

const MARGEN = { arriba: 34, derecha: 16, abajo: 28 }
const ANCHO_EJE_Y = 50

/**
 * Gráfica de línea de una sola serie: línea de 2 px, área muy suave,
 * puntos de medición y el valor destacado del punto elegido. Tocar o pasar
 * el mouse elige el punto más cercano; con el teclado, las flechas. La
 * tabla con todos los valores queda para lectores de pantalla.
 */
export function GraficoLinea({ puntos, formatoValor, formatoEje, etiqueta, alto = 220, className }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const ID_DEGRADADO = `degradado-${React.useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const [elegido, setElegido] = React.useState(puntos.length - 1)
  const indice = Math.min(Math.max(0, elegido), puntos.length - 1)

  const x0 = ANCHO_EJE_Y
  const x1 = Math.max(x0 + 40, ancho - MARGEN.derecha)
  const y0 = MARGEN.arriba
  const y1 = alto - MARGEN.abajo

  const xs = puntos.map((p) => p.x)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const ys = puntos.map((p) => p.y)
  // El eje no arranca en cero, pero abarca al menos un cuarto del valor
  // máximo: así un cambio chico no parece un salto enorme.
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const minimoRango = maxY * 0.25
  const extra = Math.max(0, minimoRango - (maxY - minY))
  const dom = dominioRedondo(Math.max(0, minY - extra * 0.75), maxY + extra * 0.25)

  const px = (x: number) => (maxX === minX ? (x0 + x1) / 2 : x0 + ((x - minX) / (maxX - minX)) * (x1 - x0))
  const py = (y: number) => y1 - ((y - dom.min) / (dom.max - dom.min)) * (y1 - y0)
  const coords = puntos.map((p) => ({ x: px(p.x), y: py(p.y) }))

  const linea = coords.map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const area = coords.length ? `${linea} L${coords.at(-1)!.x.toFixed(1)},${y1} L${coords[0]!.x.toFixed(1)},${y1} Z` : ''

  // Marcas del eje horizontal: las fechas de los puntos si entran; si no, repartidas en el tiempo.
  const maxMarcas = Math.max(2, Math.floor((x1 - x0) / 58) + 1)
  const marcasX =
    puntos.length <= maxMarcas
      ? puntos.map((p) => p.x)
      : Array.from({ length: maxMarcas }, (_, i) => minX + ((maxX - minX) * i) / (maxMarcas - 1))

  const separacion = coords.length > 1 ? (x1 - x0) / (coords.length - 1) : Infinity
  const conMarcadores = separacion >= 14

  const elegir = (clienteX: number, rect: DOMRect) => {
    const x = clienteX - rect.left
    let mejor = 0
    let distancia = Infinity
    coords.forEach((c, i) => {
      const d = Math.abs(c.x - x)
      if (d < distancia) {
        distancia = d
        mejor = i
      }
    })
    setElegido(mejor)
  }

  const actual = puntos[indice]
  const c = coords[indice]
  const tooltipIzq = c ? Math.min(Math.max(c.x, 44), ancho - 44) : 0

  return (
    <div ref={ref} className={cn('relative w-full select-none', className)}>
      <div
        role="group"
        tabIndex={0}
        aria-label={`${etiqueta}. Usá las flechas para recorrer los valores.`}
        onKeyDown={(ev) => {
          if (ev.key === 'ArrowLeft') setElegido((i) => Math.max(0, i - 1))
          else if (ev.key === 'ArrowRight') setElegido((i) => Math.min(puntos.length - 1, i + 1))
          else if (ev.key === 'Home') setElegido(0)
          else if (ev.key === 'End') setElegido(puntos.length - 1)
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
          onPointerDown={(ev) => elegir(ev.clientX, ev.currentTarget.getBoundingClientRect())}
          onPointerMove={(ev) => (ev.pointerType === 'mouse' || ev.buttons) && elegir(ev.clientX, ev.currentTarget.getBoundingClientRect())}
        >
          <defs>
            <linearGradient id={ID_DEGRADADO} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--grafico)" stopOpacity="0.06" />
              <stop offset="100%" stopColor="var(--grafico)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {dom.marcas.map((v) => (
            <g key={v}>
              <line x1={x0} x2={x1} y1={py(v)} y2={py(v)} stroke="var(--linea)" strokeWidth={1} />
              <text x={x0 - 10} y={py(v)} dy="0.35em" textAnchor="end" className="fill-tinta-suave text-[11.5px] tabular-nums">
                {formatoValor(v)}
              </text>
            </g>
          ))}

          {marcasX.map((x) => (
            <g key={x}>
              <line x1={px(x)} x2={px(x)} y1={y1} y2={y1 + 4} stroke="var(--linea-fuerte)" strokeWidth={1} />
              <text x={Math.min(px(x), ancho - 22)} y={alto - 6} textAnchor="middle" className="fill-tinta-suave text-[11.5px]">
                {formatoEje(x)}
              </text>
            </g>
          ))}

          <path d={area} fill={`url(#${ID_DEGRADADO})`} />
          <path d={linea} fill="none" stroke="var(--grafico)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {c && <line x1={c.x} x2={c.x} y1={c.y} y2={y1} stroke="var(--grafico)" strokeOpacity={0.35} strokeWidth={1} />}

          {conMarcadores &&
            coords.map((p, i) =>
              i === indice ? null : (
                <circle key={i} cx={p.x} cy={p.y} r={4} fill="var(--superficie)" stroke="var(--grafico)" strokeWidth={2} />
              ),
            )}
          {c && <circle cx={c.x} cy={c.y} r={6.5} fill="var(--grafico)" stroke="var(--superficie)" strokeWidth={2} />}
        </svg>

        {actual && c && (
          <div
            className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center"
            style={{ left: tooltipIzq, top: Math.max(0, c.y - 46) }}
          >
            <span className="rounded-[8px] bg-tinta px-2 py-1 text-center leading-none whitespace-nowrap text-tinta-invertida shadow-sm">
              <span className="block text-[13px] font-semibold tabular-nums">{formatoValor(actual.y)}</span>
              <span className="mt-0.5 block text-[10.5px] whitespace-nowrap opacity-75">{actual.fecha}</span>
            </span>
            <span
              aria-hidden
              className="-mt-px size-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-tinta"
              style={{ marginLeft: (c.x - tooltipIzq) * 2 }}
            />
          </div>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {actual ? `${actual.fecha}: ${formatoValor(actual.y)}` : ''}
      </p>
      {/* La tabla va dentro de un contenedor oculto: una tabla con sr-only igual ensancha la página. */}
      <div className="sr-only">
        <table>
          <caption>{etiqueta}</caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Valor</th>
            </tr>
          </thead>
          <tbody>
            {puntos.map((p) => (
              <tr key={p.x}>
                <td>{p.fecha}</td>
                <td>{formatoValor(p.y)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
