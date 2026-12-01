import * as React from 'react'
import { ArrowRight, Dumbbell, Layers, Repeat } from 'lucide-react'
import { GraficoBarras } from '@/core/ui/graficos/grafico-barras'
import type { AsignacionRutina, CategoriaEntrenamiento, Id } from '@/domain/modelos'
import {
  comparacionesEquivalentes,
  rendimientoPorTramo,
  totalesRendimiento,
  valorDeMetrica,
  volumenDeSerie,
  type MetricaRendimiento,
  type Rango,
} from '@/domain/progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { cn } from '@/lib/cn'
import { BotonTexto, Indicador, InsigniaVariacion, SelectorEjercicio, SinDatosGrafica, TarjetaGrafica } from './componentes'
import { fechaCorta, mesCorto, mesLargo } from '@/lib/fechas'
import { textoNumero, textoVolumen } from './formato'

interface Props {
  sesiones: readonly SesionActiva[]
  asignaciones: readonly AsignacionRutina[]
  rango: Rango
  metrica: MetricaRendimiento
  alCambiarMetrica: (m: MetricaRendimiento) => void
  /** Id del ejercicio filtrado; null = todos. */
  ejercicio: Id | null
  alCambiarEjercicio: (id: Id | null) => void
  /** null si ya se está viendo todo el historial. */
  alVerTodo: (() => void) | null
}

const METRICAS: { valor: MetricaRendimiento; etiqueta: string }[] = [
  { valor: 'volumen', etiqueta: 'Volumen' },
  { valor: 'repeticiones', etiqueta: 'Repeticiones' },
  { valor: 'series', etiqueta: 'Series' },
]

const TODOS = '__todos'

export function VistaRendimiento({
  sesiones,
  asignaciones,
  rango,
  metrica,
  alCambiarMetrica,
  ejercicio,
  alCambiarEjercicio,
  alVerTodo,
}: Props) {
  // Ejercicios con registros en el período; para el volumen, solo los que lo tienen.
  const ejercicios = React.useMemo(() => {
    const vistos = new Map<Id, string>()
    for (const s of sesiones) {
      if (s.fecha < rango.desde || s.fecha > rango.hasta) continue
      for (const e of s.ejercicios) {
        const sirve =
          metrica === 'volumen'
            ? e.series.some((x) => volumenDeSerie(e, x) !== null)
            : metrica === 'repeticiones'
              ? e.medida !== 'tiempo'
              : true
        if (sirve && e.series.some((x) => x.estado === 'completada')) vistos.set(e.ejercicioId, e.nombre)
      }
    }
    return [...vistos.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [sesiones, rango, metrica])
  const filtro = ejercicio && ejercicios.some(([id]) => id === ejercicio) ? ejercicio : null

  const porTramo = React.useMemo(() => rendimientoPorTramo(sesiones, rango, filtro), [sesiones, rango, filtro])
  const totales = React.useMemo(() => totalesRendimiento(sesiones, rango, filtro), [sesiones, rango, filtro])
  const comparaciones = React.useMemo(() => comparacionesEquivalentes(sesiones, rango, metrica), [sesiones, rango, metrica])
  const porSemana = porTramo.agrupacion === 'semana'

  const formato = (v: number) => (metrica === 'volumen' ? textoVolumen(v) : textoNumero(v, 0))
  const formatoEje = (v: number) => (metrica === 'volumen' && v >= 1000 ? `${textoNumero(v / 1000)} t` : textoNumero(v, 0))
  const hayValores = porTramo.tramos.some((t) => (valorDeMetrica(t.totales, metrica) ?? 0) > 0)

  const categorias = React.useMemo(() => {
    const m = new Map<
      Id,
      {
        categoria: CategoriaEntrenamiento | null | undefined
        foto: string | null
      }
    >()
    for (const a of asignaciones) for (const d of a.plantilla.dias) m.set(d.id, { categoria: d.categoria, foto: a.plantilla.foto })
    return m
  }, [asignaciones])

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Métrica" className="flex gap-1.5">
        {METRICAS.map((m) => (
          <button
            key={m.valor}
            type="button"
            role="radio"
            aria-checked={metrica === m.valor}
            onClick={() => alCambiarMetrica(m.valor)}
            className={cn(
              'h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors',
              metrica === m.valor ? 'bg-activo-suave text-activo ring-1 ring-activo-borde' : 'bg-tarjeta text-tinta-suave',
            )}
          >
            {m.etiqueta}
          </button>
        ))}
      </div>

      <TarjetaGrafica
        idTitulo="titulo-rendimiento"
        titulo={`${METRICAS.find((m) => m.valor === metrica)!.etiqueta} por ${porSemana ? 'semana' : 'mes'}`}
        subtitulo={
          ejercicios.length > 0 ? (
            <SelectorEjercicio
              valor={filtro ?? TODOS}
              opciones={[
                { valor: TODOS, etiqueta: 'Todos los ejercicios' },
                ...ejercicios.map(([id, nombre]) => ({
                  valor: id,
                  etiqueta: nombre,
                })),
              ]}
              alCambiar={(v) => alCambiarEjercicio(v === TODOS ? null : v)}
            />
          ) : undefined
        }
      >
        {hayValores ? (
          <>
            <GraficoBarras
              key={`${rango.desde}|${metrica}|${filtro}`}
              etiqueta={`${METRICAS.find((m) => m.valor === metrica)!.etiqueta} por ${porSemana ? 'semana' : 'mes'}`}
              barras={porTramo.tramos.map((t) => ({
                eje: porSemana ? fechaCorta(t.desde) : mesCorto(t.desde),
                valor: valorDeMetrica(t.totales, metrica) ?? 0,
                detalle: porSemana ? `Semana del ${fechaCorta(t.desde)}` : mesLargo(t.desde),
              }))}
              formatoValor={formato}
              formatoEje={formatoEje}
            />
            {metrica === 'volumen' && (
              <p className="mt-1 px-1 text-[12px] leading-snug text-tinta-tenue">
                Peso × repeticiones de las series con carga. Más volumen no siempre es más fuerza.
              </p>
            )}
          </>
        ) : (
          <SinDatosGrafica
            titulo={metrica === 'volumen' ? 'Sin series con carga en este período' : 'Sin entrenamientos en este período'}
            texto={metrica === 'volumen' ? 'El volumen solo se calcula en ejercicios con peso.' : 'Probá con un período más largo.'}
            accion={alVerTodo ? <BotonTexto onClick={alVerTodo}>Ver todo el historial</BotonTexto> : undefined}
          />
        )}
      </TarjetaGrafica>

      <div className="grid grid-cols-3 border-y border-linea py-4">
        <Indicador
          icono={Dumbbell}
          valor={totales.volumen === null ? null : textoVolumen(totales.volumen)}
          etiqueta="Volumen total"
          sinDato="Sin series con carga"
        />
        <Indicador icono={Repeat} valor={textoNumero(totales.repeticiones, 0)} etiqueta="Repeticiones" />
        <Indicador icono={Layers} valor={textoNumero(totales.series, 0)} etiqueta="Series" />
      </div>

      <section aria-labelledby="titulo-comparables" className="pt-3">
        <h2 id="titulo-comparables" className="text-[19px] font-bold tracking-[-0.01em]">
          Sesiones comparables
        </h2>
        <p className="text-[13px] text-tinta-suave">La última de cada rutina frente a la anterior.</p>
        {comparaciones.length === 0 ? (
          <p className="mt-2 text-[14px] text-tinta-suave">Cuando repitas una rutina en este período, vas a poder compararlas acá.</p>
        ) : (
          <ul className="mt-1.5 divide-y divide-linea">
            {comparaciones.map((c) => (
              <li key={c.diaId} className="flex items-center gap-3 py-2.5">
                <FotoDeEntrenamiento
                  categoria={categorias.get(c.diaId)?.categoria ?? null}
                  fotoPropia={categorias.get(c.diaId)?.foto ?? null}
                  alt=""
                  sizes="78px"
                  className="h-[52px] w-[78px] shrink-0 rounded-[10px]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15.5px] font-semibold">{c.rutina}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13.5px] text-tinta-suave tabular-nums">
                    {formato(c.anterior.valor)}
                    <ArrowRight aria-label="a" className="size-3.5" strokeWidth={2} />
                    {formato(c.actual.valor)}
                  </span>
                  <span className="block text-[12px] text-tinta-tenue">
                    {fechaCorta(c.anterior.fecha)} y {fechaCorta(c.actual.fecha)}
                  </span>
                </span>
                {c.variacion.porcentaje !== null && <InsigniaVariacion porcentaje={c.variacion.porcentaje} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
