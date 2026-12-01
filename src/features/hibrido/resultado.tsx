import { CircleCheck, Clock, Layers, Repeat } from 'lucide-react'
import { progresoEjecucion, type EjecucionHibrida } from '@/domain/hibrido/ejecucion'
import { ETIQUETA_TIPO_BLOQUE } from '@/domain/hibrido/plan'
import { resumenEjecucion } from '@/domain/hibrido/seguimiento'
import { cn } from '@/lib/cn'
import { n, reloj, tiempo } from './formato'

/** Valores registrados de un paso, con sus unidades. */
function textoResultado(r: { metros?: number | null; repeticiones?: number | null; cargaKg?: number | null; segundos?: number | null; ritmo?: string | null }): string {
  return [
    r.metros ? `${n(r.metros)} m` : null,
    r.repeticiones ? `${n(r.repeticiones)} reps` : null,
    r.cargaKg ? `${n(r.cargaKg)} kg` : null,
    typeof r.segundos === 'number' ? tiempo(r.segundos) : null,
    r.ritmo ?? null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Resultado de una sesión por bloques: tiempo total, rondas, lo registrado
 * en cada bloque y los parciales por estación. Solo lo que se registró.
 */
export function ResultadoEjecucion({ ejecucion: e, className }: { ejecucion: EjecucionHibrida; className?: string }) {
  const r = resumenEjecucion(e, new Date())
  const p = progresoEjecucion(e)
  const rondas = r.bloques.filter((b) => b.rondasPlanificadas || b.rondasCompletas !== null)
  const datos = [
    { icono: Clock, valor: reloj(r.tiempoTotalMs), etiqueta: 'Tiempo total' },
    { icono: CircleCheck, valor: `${p.completados} de ${p.total}`, etiqueta: 'Pasos' },
    ...(rondas.length
      ? [{ icono: Repeat, valor: rondas.map((b) => `${b.rondasCompletas ?? 0}${b.rondasPlanificadas ? `/${b.rondasPlanificadas}` : ''}`).join(' · '), etiqueta: 'Rondas' }]
      : [{ icono: Layers, valor: String(e.plan.bloques.length), etiqueta: 'Bloques' }]),
  ]

  return (
    <div className={className}>
      <dl className="grid grid-cols-3 border-y border-linea py-3">
        {datos.map((d, i) => (
          <div key={d.etiqueta} className={cn('min-w-0 px-2', i > 0 && 'border-l border-linea')}>
            <dd className="truncate text-[19px] leading-tight font-bold tracking-[-0.02em] tabular-nums">{d.valor}</dd>
            <dt className="mt-0.5 flex items-center gap-1 text-[12.5px] text-tinta-suave">
              <d.icono aria-hidden className="size-3.5" strokeWidth={1.9} />
              {d.etiqueta}
            </dt>
          </div>
        ))}
      </dl>

      {r.parciales.length > 0 && (
        <section className="mt-5">
          <h2 className="text-[15px] font-semibold">Parciales por movimiento</h2>
          <table className="mt-2 w-full text-[14px]">
            <thead className="sr-only">
              <tr>
                <th>Movimiento</th>
                <th>Total registrado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {r.parciales.map((x) => (
                <tr key={x.movimientoId}>
                  <td className="py-2 pr-3 font-medium">
                    {x.nombre}
                    {x.veces > 1 && <span className="font-normal text-tinta-suave"> × {x.veces}</span>}
                  </td>
                  <td className="py-2 text-right text-tinta-suave tabular-nums">
                    {textoResultado({ metros: x.metros, repeticiones: x.repeticiones, cargaKg: x.cargaMaxKg, segundos: x.segundos })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {r.tramos.length > 1 && (
        <section className="mt-5">
          <h2 className="text-[15px] font-semibold">Tramos de carrera</h2>
          <ol className="mt-2 flex flex-wrap gap-1.5">
            {r.tramos.map((t) => (
              <li key={t.orden} className="rounded-full bg-tarjeta px-3 py-1.5 text-[13px] tabular-nums">
                {t.orden}. {t.metros ? `${n(t.metros)} m · ` : ''}
                {tiempo(t.segundos)}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-5 space-y-4">
        {r.bloques.map((b) => (
          <div key={b.indice}>
            <h2 className="flex items-baseline justify-between gap-3 text-[15px] font-semibold">
              <span>
                Bloque {b.indice + 1} · {b.titulo || ETIQUETA_TIPO_BLOQUE[b.tipo as keyof typeof ETIQUETA_TIPO_BLOQUE]}
              </span>
              {typeof b.segundos === 'number' && <span className="text-[13px] font-normal text-tinta-suave tabular-nums">{tiempo(b.segundos)}</span>}
            </h2>
            {b.pasos.length > 0 ? (
              <ul className="mt-1.5 divide-y divide-linea text-[14px]">
                {b.pasos.map(({ item, resultado }) => (
                  <li key={item.clave} className="flex justify-between gap-3 py-1.5">
                    <span>
                      {item.nombre}
                      {item.serie ? <span className="text-tinta-suave"> · serie {item.serie}</span> : item.ronda ? <span className="text-tinta-suave"> · ronda {item.ronda}</span> : null}
                    </span>
                    <span className={cn('text-right tabular-nums', resultado ? 'text-tinta-suave' : 'text-tinta-tenue')}>
                      {resultado ? (resultado.omitido ? 'Salteado' : textoResultado(resultado) || 'Hecho') : 'Sin registrar'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              b.rondasCompletas !== null && <p className="mt-1 text-[14px] text-tinta-suave">{b.rondasCompletas} rondas completas</p>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
