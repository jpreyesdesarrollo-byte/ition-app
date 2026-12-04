import * as React from 'react'
import { ArrowDown, ArrowUp, Equal, Trophy } from 'lucide-react'
import { GraficoLinea } from '@/core/ui/graficos/grafico-linea'
import type { AsignacionRutina } from '@/domain/modelos'
import { evolucionesDeFuerza, recordsDelPeriodo, variacionDe, type EvolucionEjercicio, type Rango } from '@/domain/progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { TarjetaFoto } from '@/features/imagenes/tarjeta-foto'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaCorta, fechaDiaMes } from '@/lib/fechas'
import { BotonTexto, InsigniaVariacion, SinDatosGrafica } from './componentes'
import { textoValor } from './formato'

interface Props {
  sesiones: readonly SesionActiva[]
  asignaciones: readonly AsignacionRutina[]
  rango: Rango
  hoy: Date
  /** Clave del ejercicio elegido (de la dirección); null = el predeterminado. */
  ejercicio: string | null
  alElegirEjercicio: (clave: string) => void
  /** null si ya se está viendo todo el historial. */
  alVerTodo: (() => void) | null
}

/**
 * El ejercicio que se muestra si no se eligió otro: entre los de carga, el
 * de más registros en el período (la evolución más completa) y, a la par, el
 * de mayor carga actual (el ejercicio principal). Sin ejercicios con carga,
 * el que tenga más registros.
 */
function predeterminado(ev: readonly EvolucionEjercicio[]): EvolucionEjercicio | undefined {
  const conCarga = ev.filter((e) => e.criterio === 'carga_maxima' && e.puntos.length >= 2)
  conCarga.sort((a, b) => b.puntos.length - a.puntos.length || (b.puntos.at(-1)?.valor ?? 0) - (a.puntos.at(-1)?.valor ?? 0))
  return conCarga[0] ?? ev[0]
}

const CRITERIO: Record<EvolucionEjercicio['criterio'], string> = {
  carga_maxima: 'Carga máxima',
  repeticiones_maximas: 'Repeticiones máximas',
  segundos_maximos: 'Tiempo máximo',
}

export function VistaFuerza({ sesiones, rango, ejercicio, alElegirEjercicio, alVerTodo }: Props) {
  const evoluciones = React.useMemo(() => evolucionesDeFuerza(sesiones, rango), [sesiones, rango])
  const records = React.useMemo(() => recordsDelPeriodo(sesiones, rango), [sesiones, rango])
  const grafico = React.useRef<HTMLElement>(null)

  const elegida = evoluciones.find((e) => e.clave === ejercicio) ?? predeterminado(evoluciones)

  if (!elegida) {
    return (
      <div className="rounded-[20px] border border-linea bg-superficie">
        <SinDatosGrafica
          titulo="Sin entrenamientos en este período"
          texto="Probá con un período más largo para ver tu evolución."
          accion={alVerTodo ? <BotonTexto onClick={alVerTodo}>Ver todo el historial</BotonTexto> : undefined}
        />
      </div>
    )
  }

  const v = variacionDe(elegida)
  const formato = (n: number) => textoValor(n, elegida.unidad)
  const orden = [elegida, ...evoluciones.filter((e) => e.clave !== elegida.clave)]

  return (
    <div className="space-y-4 pt-1">
      <ul aria-label="Ejercicios" className="-mx-4 flex gap-3 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]">
        {orden.map((e) => {
          const activa = e.clave === elegida.clave
          const ultimo = e.puntos.at(-1)!
          return (
            <li key={e.clave} className="shrink-0">
              <button
                type="button"
                aria-pressed={activa}
                onClick={() => alElegirEjercicio(e.clave)}
                className={cn('block rounded-[20px] text-left active:opacity-85', activa && 'outline-2 outline-offset-3 outline-marca-elegido')}
              >
                <TarjetaFoto claveFoto={e.claveFoto} className="h-[176px] w-[150px] rounded-[20px]">
                  <span data-varias-lineas className="line-clamp-2 block text-[13.5px] leading-tight font-semibold">{e.nombre}</span>
                  <span className="mt-1 block font-display text-[26px] leading-none font-light tabular-nums">{textoValor(ultimo.valor, e.unidad)}</span>
                  <Cambio ev={e} />
                </TarjetaFoto>
              </button>
            </li>
          )
        })}
      </ul>

      <section ref={grafico} aria-labelledby="titulo-grafico-fuerza" className="scroll-mt-4 rounded-[20px] border border-linea bg-superficie px-4 pt-4 pb-3 [--grafico:var(--marca)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="titulo-grafico-fuerza" className="truncate text-[16px] font-semibold">
              {elegida.nombre}
            </h3>
            <p className="text-[13px] text-tinta-suave">{CRITERIO[elegida.criterio]} de cada día</p>
          </div>
          {v && v.porcentaje !== null && <InsigniaVariacion porcentaje={v.porcentaje} />}
        </div>
        <div className="mt-2">
          {elegida.puntos.length >= 2 ? (
            <GraficoLinea
              key={`${elegida.clave}|${rango.desde}`}
              etiqueta={`${CRITERIO[elegida.criterio]} en ${elegida.nombre}`}
              puntos={elegida.puntos.map((p) => ({
                x: desdeFechaISO(p.fecha).getTime(),
                y: p.valor,
                fecha: fechaCorta(p.fecha),
              }))}
              formatoValor={formato}
              formatoEje={(x) => fechaCorta(aFechaISO(new Date(x)))}
            />
          ) : (
            <SinDatosGrafica
              titulo={`${formato(elegida.puntos[0]!.valor)} el ${fechaDiaMes(elegida.puntos[0]!.fecha)}`}
              texto="Con un registro más de este ejercicio vas a ver cómo evoluciona."
            />
          )}
        </div>
      </section>

      {records.length > 0 && (
        <section aria-labelledby="titulo-records" className="pt-2">
          <h3 id="titulo-records" className="text-[15px] font-semibold">
            Récords del período
          </h3>
          <ul className="mt-1.5 divide-y divide-linea border-t border-linea">
            {records.map((r) => (
              <li key={r.clave} className="flex items-center gap-3 py-3">
                <Trophy aria-hidden className="size-5 shrink-0 text-marca-elegido" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15.5px] font-medium">{r.nombre}</span>
                  <span className="block text-[13px] text-tinta-suave">
                    Nuevo récord · {fechaDiaMes(r.fecha)} · antes {textoValor(r.anterior, r.unidad)}
                  </span>
                </span>
                <span className="shrink-0 font-display text-[21px] font-light tabular-nums">{textoValor(r.valor, r.unidad)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** «Subió 10 kg», «Bajó 2,5 kg» o «Igual»; con un solo registro, nada. */
function Cambio({ ev }: { ev: EvolucionEjercicio }) {
  const v = variacionDe(ev)
  if (!v) return null
  const sube = v.diferencia > 0
  const baja = v.diferencia < 0
  const Icono = sube ? ArrowUp : baja ? ArrowDown : Equal
  return (
    <span className={cn('mt-0.5 flex items-center gap-1 text-[12px]', sube ? 'text-[#7FE0B8]' : baja ? 'text-[#FFB4A4]' : 'text-white/75')}>
      <Icono aria-hidden className="size-3" strokeWidth={2.5} />
      {sube ? `Subió ${textoValor(v.diferencia, ev.unidad)}` : baja ? `Bajó ${textoValor(-v.diferencia, ev.unidad)}` : 'Igual'}
    </span>
  )
}
