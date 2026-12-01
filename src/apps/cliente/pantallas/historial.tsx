import * as React from 'react'
import { ArrowLeft, CalendarDays, Dumbbell, Layers, Timer } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { agruparPorMes, entradasDelHistorial, filtrarHistorial, programasDelHistorial, totalesDelHistorial } from '@/domain/historial'
import type { AsignacionRutina } from '@/domain/modelos'
import { rangoDePeriodo, type Periodo } from '@/domain/progreso'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { EncabezadoMes, FiltroHistorial, FilaHistorial, MetricaHistorial, textoTiempo } from '@/features/historial/componentes'
import { PERIODOS } from '@/features/progreso/componentes'
import { textoNumero } from '@/features/progreso/formato'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { rutaEntrenamientos, rutaResumen } from '../rutas'

const PERIODO_INICIAL: Periodo = '3m'
const TODOS = 'todos'

/**
 * Historial del alumno: cada entrenamiento completado, agrupado por el mes
 * en que se hizo, de lo más reciente a lo más antiguo. Sale de las mismas
 * sesiones que Progreso y el Resumen (servidor y dispositivo, sin repetir);
 * tocar uno abre su resumen.
 */
export default function Historial() {
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { sesion } = useSesion()
  const [params, setParams] = useSearchParams()
  const [hoy] = React.useState(() => new Date())

  const periodo: Periodo = PERIODOS.find((p) => p.valor === params.get('periodo'))?.valor ?? PERIODO_INICIAL
  const programaParam = params.get('programa')

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const historial = useHistorial(cliente.data?.id)
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)

  const entradas = React.useMemo(() => entradasDelHistorial(historial.data ?? []), [historial.data])
  const programas = React.useMemo(() => programasDelHistorial(entradas), [entradas])
  const programaId = programas.some((p) => p.id === programaParam) ? programaParam : null
  const filtradas = React.useMemo(() => {
    const masVieja = entradas.at(-1)?.fechaReal ?? null
    return filtrarHistorial(entradas, rangoDePeriodo(periodo, hoy, masVieja), programaId)
  }, [entradas, periodo, hoy, programaId])
  const meses = React.useMemo(() => agruparPorMes(filtradas), [filtradas])
  const totales = totalesDelHistorial(filtradas)

  // Para la foto de cada fila: el día de la rutina, si su programa todavía se conoce.
  const fotoDe = React.useCallback(
    (asignacionId: string, diaId: string) => {
      const a: AsignacionRutina | undefined = asignaciones.data?.find((x) => x.id === asignacionId)
      return { categoria: a?.plantilla.dias.find((d) => d.id === diaId)?.categoria ?? null, fotoPropia: a?.plantilla.foto ?? null }
    },
    [asignaciones.data],
  )

  const cambiar = (cambios: Record<string, string | null>) =>
    setParams(
      (p) => {
        for (const [k, v] of Object.entries(cambios)) {
          if (v === null) p.delete(k)
          else p.set(k, v)
        }
        return p
      },
      { replace: true },
    )

  const error = cliente.isError || historial.isError
  const cargando = cliente.isPending || (cliente.data && historial.isPending)

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-2 pt-2">
        <button
          type="button"
          onClick={() => (ubicacion.key !== 'default' ? navegar(-1) : navegar(rutaEntrenamientos()))}
          aria-label="Volver"
          className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-full text-tinta"
        >
          <ArrowLeft aria-hidden className="size-6" strokeWidth={2} />
        </button>
        <div className="min-w-0 pt-0.5">
          <h1 className="text-[28px] leading-none font-bold tracking-[-0.025em]">Historial</h1>
          <p className="mt-1.5 text-[15px] text-tinta-suave">Tus entrenamientos realizados</p>
        </div>
      </header>

      {error ? (
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void historial.refetch()
          }}
        />
      ) : cargando ? (
        <EstadoCarga etiqueta="Cargando tu historial" />
      ) : entradas.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay entrenamientos"
          texto="Cuando completes tu primer entrenamiento, lo vas a ver acá con su resumen."
          accion={
            <Link to={rutaEntrenamientos()} className="text-[15px] underline underline-offset-4">
              Ver tus entrenamientos
            </Link>
          }
        />
      ) : (
        <div className="animate-aparecer space-y-4">
          <section aria-label="Resumen" className="grid grid-cols-2 gap-3">
            <MetricaHistorial
              icono={Dumbbell}
              claseIcono="rotate-45"
              valor={textoNumero(totales.completados, 0)}
              etiqueta="Entrenamientos completados"
            />
            <MetricaHistorial
              icono={Timer}
              valor={totales.tiempoMs > 0 ? textoTiempo(totales.tiempoMs) : null}
              etiqueta="Tiempo total entrenado"
            />
          </section>

          <div className="flex gap-2">
            <FiltroHistorial
              icono={CalendarDays}
              etiqueta="Período"
              valor={periodo}
              opciones={PERIODOS}
              alCambiar={(p) => cambiar({ periodo: p })}
            />
            <FiltroHistorial
              icono={Layers}
              className="flex-1"
              etiqueta="Programa"
              valor={programaId ?? TODOS}
              opciones={[{ valor: TODOS, etiqueta: 'Todos los programas' }, ...programas.map((p) => ({ valor: p.id, etiqueta: p.nombre }))]}
              alCambiar={(v) => cambiar({ programa: v === TODOS ? null : v })}
            />
          </div>

          {meses.length === 0 ? (
            <EstadoVacio
              titulo="Sin entrenamientos en este período"
              texto="Probá con otro período u otro programa."
              accion={
                <button
                  type="button"
                  onClick={() => cambiar({ periodo: null, programa: null })}
                  className="text-[15px] underline underline-offset-4"
                >
                  Ver todo el historial
                </button>
              }
            />
          ) : (
            meses.map((g) => (
              <section key={g.mes} aria-labelledby={`mes-${g.mes}`}>
                <EncabezadoMes id={`mes-${g.mes}`} mes={g.mes} />
                <ul className="mt-1.5 space-y-2" aria-labelledby={`mes-${g.mes}`}>
                  {g.entradas.map((e) => (
                    <FilaHistorial
                      key={e.sesion.id}
                      entrada={e}
                      {...fotoDe(e.sesion.asignacionId, e.sesion.diaId)}
                      alAbrir={() => navegar(rutaResumen(e.sesion.id))}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}
    </div>
  )
}
