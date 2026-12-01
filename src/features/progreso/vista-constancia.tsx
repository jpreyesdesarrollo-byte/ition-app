import * as React from 'react'
import { CalendarCheck, CalendarDays, Flame, Percent } from 'lucide-react'
import { GraficoBarras } from '@/core/ui/graficos/grafico-barras'
import type { AsignacionRutina } from '@/domain/modelos'
import { constancia as calcularConstancia, rachaSemanas, type Rango } from '@/domain/progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { BotonTexto, Indicador, InsigniaNeutra, SinDatosGrafica, TarjetaGrafica } from './componentes'
import { fechaCorta, mesCorto, mesLargo } from '@/lib/fechas'
import { textoNumero, textoPorcentajeEntero } from './formato'

interface Props {
  sesiones: readonly SesionActiva[]
  asignaciones: readonly AsignacionRutina[]
  rango: Rango
  hoy: Date
  /** null si ya se está viendo todo el historial. */
  alVerTodo: (() => void) | null
}

export function VistaConstancia({ sesiones, asignaciones, rango, hoy, alVerTodo }: Props) {
  const c = React.useMemo(() => calcularConstancia(asignaciones, sesiones, rango, hoy), [asignaciones, sesiones, rango, hoy])
  const racha = React.useMemo(() => rachaSemanas(asignaciones, sesiones, hoy), [asignaciones, sesiones, hoy])
  const porSemana = c.agrupacion === 'semana'

  if (c.programadas === 0 && c.realizadas === 0) {
    return (
      <TarjetaGrafica idTitulo="titulo-constancia" titulo="Constancia">
        <SinDatosGrafica
          titulo={asignaciones.length === 0 ? 'Todavía no tenés rutinas programadas' : 'Nada programado en este período'}
          texto={
            asignaciones.length === 0
              ? 'Cuando tu entrenador te asigne una rutina, acá vas a ver cuánto la cumplís.'
              : 'Tu constancia se mide contra los entrenamientos que tenías programados.'
          }
          accion={asignaciones.length > 0 && alVerTodo ? <BotonTexto onClick={alVerTodo}>Ver todo el historial</BotonTexto> : undefined}
        />
      </TarjetaGrafica>
    )
  }

  return (
    <div className="space-y-3">
      <TarjetaGrafica
        idTitulo="titulo-constancia"
        titulo={porSemana ? 'Entrenamientos por semana' : 'Entrenamientos por mes'}
        subtitulo="Realizados frente a lo programado"
        insignia={c.porcentaje === null ? undefined : <InsigniaNeutra>{textoPorcentajeEntero(c.porcentaje)}</InsigniaNeutra>}
      >
        <GraficoBarras
          key={`${rango.desde}|${c.agrupacion}`}
          etiqueta={porSemana ? 'Entrenamientos realizados por semana' : 'Entrenamientos realizados por mes'}
          barras={c.tramos.map((t) => ({
            eje: porSemana ? fechaCorta(t.desde) : mesCorto(t.desde),
            valor: t.realizadas,
            referencia: t.programadas,
            detalle: `de ${t.programadas} · ${porSemana ? `semana del ${fechaCorta(t.desde)}` : mesLargo(t.desde)}`,
          }))}
          formatoValor={(v) => textoNumero(v, 0)}
          leyenda={['Realizados', 'Programados']}
        />
      </TarjetaGrafica>

      <div className="grid grid-cols-3 border-y border-linea py-4">
        <Indicador icono={CalendarCheck} valor={String(c.realizadas)} etiqueta={c.realizadas === 1 ? 'Realizado' : 'Realizados'} />
        <Indicador icono={CalendarDays} valor={String(c.programadas)} etiqueta={c.programadas === 1 ? 'Programado' : 'Programados'} />
        <Indicador
          icono={Percent}
          valor={c.porcentaje === null ? null : textoPorcentajeEntero(c.porcentaje)}
          etiqueta="Cumplimiento"
          sinDato="Nada programado"
        />
      </div>

      <section aria-label="Racha actual" className="flex items-center gap-3 rounded-[16px] bg-tarjeta p-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-activo-suave text-activo">
          <Flame aria-hidden className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          {racha > 0 ? (
            <>
              <p className="text-[16px] font-semibold">
                {racha} {racha === 1 ? 'semana' : 'semanas'} al día
              </p>
              <p className="text-[13.5px] leading-snug text-tinta-suave">Seguidas, cumpliendo todo lo que tenías programado.</p>
            </>
          ) : (
            <>
              <p className="text-[16px] font-semibold">Racha en cero</p>
              <p className="text-[13.5px] leading-snug text-tinta-suave">Empieza cuando completes una semana entera de tu plan.</p>
            </>
          )}
        </div>
      </section>
      <p className="px-1 text-[12px] leading-snug text-tinta-tenue">Los días sin entrenamiento programado no cuentan en contra.</p>
    </div>
  )
}
