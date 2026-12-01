import * as React from 'react'
import { ChevronDown, ChevronRight, CircleCheck, Clock, Info, Layers, SignalMedium } from 'lucide-react'
import type { Bloque, MovimientoBiblioteca, SesionPlanificada } from '@/domain/hibrido/modelos'
import { movimientoPorId } from '@/domain/hibrido/movimientos'
import { duracionBloque, duracionPlan, ETIQUETA_TIPO_BLOQUE } from '@/domain/hibrido/plan'
import { cn } from '@/lib/cn'
import { duracionCorta, ETIQUETA_NIVEL, subtituloBloque, textoObjetivo } from './formato'
import { IconoBloque, IconoDescanso, IconoMovimiento } from './iconos'

interface Props {
  plan: SesionPlanificada
  movimientos: readonly MovimientoBiblioteca[]
  /** «Jueves 26 nov». */
  etiquetaFecha?: string | null
  /** Estado para la línea final («Listo para empezar», «Disponible el …»). */
  estado?: { texto: string; listo: boolean } | null
  /** Tocar un movimiento abre su ficha. */
  alVerMovimiento?: (m: MovimientoBiblioteca) => void
  /** Encabezado propio de la pantalla (botón volver), a la izquierda del título. */
  inicioEncabezado?: React.ReactNode
  className?: string
}

/**
 * Resumen de una sesión por bloques para el alumno (y la vista previa del
 * constructor): encabezado, duración, foco y nivel, y la lista ordenada de
 * bloques. El bloque destacado muestra sus movimientos; los demás se
 * despliegan al tocarlos.
 */
export function ResumenSesionHibrida({ plan, movimientos, etiquetaFecha, estado, alVerMovimiento, inicioEncabezado, className }: Props) {
  const duracion = duracionPlan(plan, movimientos)
  const datos = [
    duracion.minutos > 0 && { icono: Clock, valor: `${duracion.estimada ? '≈ ' : ''}${duracion.minutos} min`, etiqueta: duracion.estimada ? 'Estimada' : 'Duración' },
    plan.foco && { icono: Layers, valor: plan.foco, etiqueta: 'Foco' },
    plan.nivel && { icono: SignalMedium, valor: ETIQUETA_NIVEL[plan.nivel], etiqueta: 'Nivel' },
  ].filter(Boolean) as { icono: typeof Clock; valor: string; etiqueta: string }[]

  return (
    <div className={className}>
      <header className="flex items-start gap-2.5">
        {inicioEncabezado}
        <div className="min-w-0 flex-1">
          <h1 className="text-[27px] leading-[1.1] font-bold tracking-[-0.025em] text-balance">{plan.titulo.trim() || 'Sesión sin título'}</h1>
          {plan.subtitulo && <p className="mt-1 text-[16px] text-tinta-suave">{plan.subtitulo}</p>}
          {etiquetaFecha && <p className="mt-2.5 inline-flex h-7 items-center rounded-full bg-tarjeta px-3 text-[13px] text-tinta-suave">{etiquetaFecha}</p>}
        </div>
      </header>

      {datos.length > 0 && (
        <dl className="mt-5 grid border-y border-linea py-3" style={{ gridTemplateColumns: `repeat(${datos.length}, minmax(0, 1fr))` }}>
          {datos.map((d, i) => (
            <div key={d.etiqueta} className={cn('flex min-w-0 items-start gap-1.5 px-1.5 first:pl-0', i > 0 && 'border-l border-linea')}>
              <d.icono aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} />
              <div lang="es" className="min-w-0">
                <dd className="line-clamp-2 text-[14px] leading-tight font-semibold break-words hyphens-auto">{d.valor}</dd>
                <dt className="text-[12.5px] leading-tight text-tinta-suave">{d.etiqueta}</dt>
              </div>
            </div>
          ))}
        </dl>
      )}

      {plan.instrucciones && <p className="mt-4 text-[14px] leading-relaxed text-tinta-suave">{plan.instrucciones}</p>}

      {plan.bloques.length === 0 ? (
        <p className="mt-5 rounded-[16px] border border-dashed border-linea-fuerte px-4 py-6 text-center text-[14px] text-tinta-tenue">Todavía no hay bloques.</p>
      ) : (
        <ol className="mt-4 space-y-2.5" aria-label="Bloques de la sesión">
          {plan.bloques.map((b, i) => (
            <TarjetaBloque key={b.id} bloque={b} numero={i + 1} movimientos={movimientos} alVerMovimiento={alVerMovimiento} />
          ))}
        </ol>
      )}

      {estado && plan.bloques.length > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-full border border-linea px-4 py-2.5 text-[13.5px]">
          <span className="shrink-0">
            {plan.bloques.length} {plan.bloques.length === 1 ? 'bloque' : 'bloques'}
          </span>
          <span aria-hidden className="flex min-w-0 flex-1 gap-1">
            {plan.bloques.map((b) => (
              <span key={b.id} className="h-[5px] flex-1 rounded-full bg-tarjeta-fuerte" />
            ))}
          </span>
          <span className={cn('flex shrink-0 items-center gap-1.5', estado.listo ? 'text-tinta' : 'text-tinta-suave')}>
            {estado.listo && <CircleCheck aria-hidden className="size-4 text-hecho" strokeWidth={2} />}
            {estado.texto}
          </span>
        </div>
      )}
    </div>
  )
}

function Chip({ children, icono: Icono }: { children: React.ReactNode; icono?: typeof Clock | undefined }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-tarjeta px-2.5 text-[12.5px] text-tinta-suave">
      {Icono && <Icono aria-hidden className="size-3.5" strokeWidth={1.9} />}
      {children}
    </span>
  )
}

function chipsDeBloque(b: Bloque, movimientos: readonly MovimientoBiblioteca[]): { texto: string; icono?: typeof Clock }[] {
  const d = duracionBloque(b, movimientos)
  const minutos = Math.round(d.segundos / 60)
  if (b.tipo === 'strength') {
    const series = b.pasos.reduce((t, p) => t + (p.objetivo.series ?? 0), 0)
    return [{ texto: `${series} ${series === 1 ? 'serie' : 'series'}`, icono: Layers }, { texto: ETIQUETA_TIPO_BLOQUE[b.tipo] }]
  }
  const chips: { texto: string; icono?: typeof Clock }[] = []
  if (minutos > 0) chips.push({ texto: `${d.estimada ? '≈ ' : ''}${minutos} min`, icono: Clock })
  chips.push({ texto: ETIQUETA_TIPO_BLOQUE[b.tipo] })
  return chips
}

function TarjetaBloque({
  bloque: b,
  numero,
  movimientos,
  alVerMovimiento,
}: {
  bloque: Bloque
  numero: number
  movimientos: readonly MovimientoBiblioteca[]
  alVerMovimiento: ((m: MovimientoBiblioteca) => void) | undefined
}) {
  const destacado = !!b.destacado
  const [abierto, setAbierto] = React.useState(destacado)
  const idPasos = React.useId()
  const descansoRonda = b.descansoEntreRondasSegundos && (b.tipo === 'circuit' || b.tipo === 'for_time') ? b.descansoEntreRondasSegundos : null
  const recuperacion = b.tipo === 'intervals' && b.intervalo?.recuperacionSegundos ? b.intervalo.recuperacionSegundos : null

  return (
    <li className={cn('rounded-[18px] border p-3.5', destacado ? 'border-acento-borde bg-acento-suave' : 'border-linea bg-superficie')}>
      <button
        type="button"
        onClick={() => setAbierto((x) => !x)}
        aria-expanded={abierto}
        aria-controls={idPasos}
        className="flex w-full items-start gap-3 text-left"
      >
        <span className={cn('flex size-[52px] shrink-0 items-center justify-center rounded-[14px]', destacado ? 'bg-superficie/80' : 'bg-tarjeta')}>
          <IconoBloque tipo={b.tipo} className="size-[22px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="inline-flex h-6 items-center rounded-full bg-tarjeta-fuerte/70 px-2 text-[12px] text-tinta-suave">Bloque {numero}</span>
            {destacado && <span className="rounded-full bg-superficie px-2.5 py-1 text-[12px] font-semibold text-acento">Bloque clave</span>}
          </span>
          <span className="mt-1 block text-[18.5px] leading-tight font-semibold tracking-[-0.015em]">{b.titulo.trim() || ETIQUETA_TIPO_BLOQUE[b.tipo]}</span>
          <span className="mt-0.5 block text-[14px] leading-snug text-tinta-suave">{subtituloBloque(b)}</span>
          {!destacado && (
            <span className="mt-2 flex flex-wrap gap-1.5">
              {chipsDeBloque(b, movimientos).map((c) => (
                <Chip key={c.texto} icono={c.icono}>
                  {c.texto}
                </Chip>
              ))}
            </span>
          )}
        </span>
        {!destacado &&
          (abierto ? (
            <ChevronDown aria-hidden className="mt-4 size-5 shrink-0 text-tinta-suave" strokeWidth={1.8} />
          ) : (
            <ChevronRight aria-hidden className="mt-4 size-5 shrink-0 text-tinta-suave" strokeWidth={1.8} />
          ))}
      </button>

      {abierto && b.pasos.length > 0 && (
        <ul id={idPasos} className="mt-3 space-y-1.5">
          {b.pasos.map((p) => {
            const m = movimientoPorId(movimientos, p.movimientoId)
            const objetivo = textoObjetivo(b.tipo === 'intervals' && b.intervalo ? { ...p.objetivo, ...(b.intervalo.porDistanciaMetros ? { metros: b.intervalo.porDistanciaMetros } : { segundos: b.intervalo.trabajoSegundos }) } : p.objetivo)
            const contenido = (
              <>
                <IconoMovimiento id={p.movimientoId} tipo={m?.tipo} className="size-[19px] shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold">{p.nombre}</span>
                  {objetivo && <span> · {objetivo}{p.lado === 'cada_lado' ? ' por lado' : ''}</span>}
                </span>
                {m && alVerMovimiento && <Info aria-hidden className="size-4 shrink-0 text-tinta-tenue" strokeWidth={1.8} />}
              </>
            )
            return (
              <li key={p.id}>
                {m && alVerMovimiento ? (
                  <button
                    type="button"
                    onClick={() => alVerMovimiento(m)}
                    aria-label={`${p.nombre}${objetivo ? `, ${objetivo}` : ''}. Ver técnica`}
                    className={cn('flex min-h-11 w-full items-center gap-3 rounded-[12px] border px-3 text-left text-[15px]', destacado ? 'border-acento-borde/70 bg-superficie' : 'border-linea bg-superficie')}
                  >
                    {contenido}
                  </button>
                ) : (
                  <div className={cn('flex min-h-11 items-center gap-3 rounded-[12px] border px-3 text-[15px]', destacado ? 'border-acento-borde/70 bg-superficie' : 'border-linea bg-superficie')}>{contenido}</div>
                )}
              </li>
            )
          })}
          {(descansoRonda || recuperacion) && (
            <li className={cn('flex min-h-11 items-center gap-3 rounded-[12px] border px-3 text-[15px]', destacado ? 'border-acento-borde/70 bg-superficie' : 'border-linea bg-superficie')}>
              <IconoDescanso aria-hidden className="size-[19px] shrink-0" strokeWidth={1.7} />
              <span>
                <span className="font-semibold">Descanso</span> · {duracionCorta((descansoRonda ?? recuperacion)!)}
                {descansoRonda ? <span className="text-tinta-suave"> entre rondas</span> : null}
              </span>
            </li>
          )}
        </ul>
      )}
    </li>
  )
}
