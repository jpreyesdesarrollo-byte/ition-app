import * as React from 'react'
import { ArrowRight, Dumbbell, Flame, Layers } from 'lucide-react'
import { GraficoLinea } from '@/core/ui/graficos/grafico-linea'
import type { AsignacionRutina } from '@/domain/modelos'
import {
  constancia as calcularConstancia,
  completadasEn,
  evolucionesDeFuerza,
  principalesAvances,
  variacionDe,
  type Avance,
  type EvolucionEjercicio,
  type Rango,
} from '@/domain/progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { aFechaISO, desdeFechaISO, fechaCorta, fechaDiaMes } from '@/lib/fechas'
import { BotonTexto, Indicador, InsigniaVariacion, SelectorEjercicio, SinDatosGrafica, TarjetaGrafica } from './componentes'
import { textoDiferencia, textoPorcentajeEntero, textoValor } from './formato'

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

export function VistaFuerza({ sesiones, asignaciones, rango, hoy, ejercicio, alElegirEjercicio, alVerTodo }: Props) {
  const evoluciones = React.useMemo(() => evolucionesDeFuerza(sesiones, rango), [sesiones, rango])
  const avances = React.useMemo(() => principalesAvances(evoluciones), [evoluciones])
  const entrenamientos = React.useMemo(() => completadasEn(sesiones, rango).length, [sesiones, rango])
  const constancia = React.useMemo(() => calcularConstancia(asignaciones, sesiones, rango, hoy), [asignaciones, sesiones, rango, hoy])
  const tarjeta = React.useRef<HTMLDivElement>(null)

  const elegida = evoluciones.find((e) => e.clave === ejercicio) ?? predeterminado(evoluciones)
  const v = elegida ? variacionDe(elegida) : null

  if (!elegida) {
    return (
      <TarjetaGrafica idTitulo="titulo-fuerza" titulo="Evolución de fuerza">
        <SinDatosGrafica
          titulo="Sin entrenamientos en este período"
          texto="Probá con un período más largo para ver tu evolución."
          accion={alVerTodo ? <BotonTexto onClick={alVerTodo}>Ver todo el historial</BotonTexto> : undefined}
        />
      </TarjetaGrafica>
    )
  }

  const formato = (n: number) => textoValor(n, elegida.unidad)

  return (
    <div className="space-y-3">
      <div ref={tarjeta} className="scroll-mt-4">
        <TarjetaGrafica
          idTitulo="titulo-fuerza"
          titulo="Evolución de fuerza"
          subtitulo={
            <SelectorEjercicio
              valor={elegida.clave}
              opciones={evoluciones.map((e) => ({
                valor: e.clave,
                etiqueta: e.nombre,
              }))}
              alCambiar={alElegirEjercicio}
            />
          }
          insignia={v && v.porcentaje !== null ? <InsigniaVariacion porcentaje={v.porcentaje} /> : undefined}
        >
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
          <p className="mt-1 px-1 text-[12px] text-tinta-tenue">{CRITERIO[elegida.criterio]} de cada día</p>
        </TarjetaGrafica>
      </div>

      <div className="grid grid-cols-3 border-y border-linea py-4">
        <Indicador
          icono={Dumbbell}
          valor={v ? textoDiferencia(v.diferencia, elegida.unidad) : null}
          etiqueta={`En ${elegida.nombre.toLocaleLowerCase()}`}
          sinDato="Falta otro registro"
        />
        <Indicador icono={Layers} valor={String(entrenamientos)} etiqueta={entrenamientos === 1 ? 'Entrenamiento' : 'Entrenamientos'} />
        <Indicador
          icono={Flame}
          valor={constancia.porcentaje === null ? null : textoPorcentajeEntero(constancia.porcentaje)}
          etiqueta="Constancia"
          sinDato="Sin rutina programada"
        />
      </div>

      <Avances
        avances={avances}
        alElegir={(clave) => {
          alElegirEjercicio(clave)
          tarjeta.current?.scrollIntoView?.({
            behavior: 'smooth',
            block: 'start',
          })
        }}
      />
    </div>
  )
}

const VISIBLES = 3

function Avances({ avances, alElegir }: { avances: Avance[]; alElegir: (clave: string) => void }) {
  const [todos, setTodos] = React.useState(false)
  const lista = todos ? avances : avances.slice(0, VISIBLES)
  return (
    <section aria-labelledby="titulo-avances" className="pt-3">
      <h2 id="titulo-avances" className="text-[19px] font-bold tracking-[-0.01em]">
        Tus principales avances
      </h2>
      {avances.length === 0 ? (
        <p className="mt-2 text-[14px] text-tinta-suave">Todavía no hay mejoras para comparar en este período.</p>
      ) : (
        <ul className="mt-1.5 divide-y divide-linea">
          {lista.map((a) => (
            <li key={a.clave}>
              <button type="button" onClick={() => alElegir(a.clave)} className="flex w-full items-center gap-3 py-2.5 text-left">
                <MiniaturaEjercicio claveFoto={a.claveFoto} nombre={a.nombre} className="h-[52px] w-[78px] shrink-0 rounded-[10px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15.5px] font-semibold">{a.nombre}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[13.5px] text-tinta-suave tabular-nums">
                    {textoValor(a.variacion.anterior, a.unidad)}
                    <ArrowRight aria-label="a" className="size-3.5" strokeWidth={2} />
                    {textoValor(a.variacion.actual, a.unidad)}
                  </span>
                </span>
                <InsigniaVariacion porcentaje={a.variacion.porcentaje} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {avances.length > VISIBLES && (
        <button
          type="button"
          onClick={() => setTodos((t) => !t)}
          className="mt-1 h-10 text-[14px] font-medium text-tinta-suave underline-offset-4 hover:underline"
        >
          {todos ? 'Ver menos' : `Ver los ${avances.length}`}
        </button>
      )}
    </section>
  )
}
