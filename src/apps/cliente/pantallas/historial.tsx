import * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { agruparPorMes, entradasDelHistorial, filtrarHistorial, programasDelHistorial, promedioSemanal, totalesDelHistorial } from '@/domain/historial'
import type { AsignacionRutina } from '@/domain/modelos'
import { rangoDePeriodo, type Periodo } from '@/domain/progreso'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { CifraVidrio, EncabezadoMes, FiltroHistorial, FilaHistorial, textoTiempo } from '@/features/historial/componentes'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { PERIODOS } from '@/features/progreso/componentes'
import { textoNumero } from '@/features/progreso/formato'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { rutaEntrenamientos, rutaResumen } from '../rutas'
import { useBarraDeEstado } from '@/lib/use-nativo'

const PERIODO_INICIAL: Periodo = '3m'
const TODOS = 'todos'

/**
 * Historial del alumno: cada entrenamiento completado, agrupado por el mes
 * en que se hizo, de lo más reciente a lo más antiguo. Sale de las mismas
 * sesiones que Progreso y el Resumen (servidor y dispositivo, sin repetir);
 * tocar uno abre su resumen.
 */
export default function Historial() {
  // En el iPhone: la hora y la batería en blanco sobre la foto (o el azul) de arriba.
  useBarraDeEstado('clara')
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

  const etiquetaPeriodo = PERIODOS.find((p) => p.valor === periodo)?.etiqueta ?? ''
  const rango = rangoDePeriodo(periodo, hoy, entradas.at(-1)?.fechaReal ?? null)
  const ultima = filtradas[0] ?? entradas[0]
  const fotoPortada = ultima ? fotoDe(ultima.sesion.asignacionId, ultima.sesion.diaId) : { categoria: null, fotoPropia: null }
  const volver = () => (ubicacion.key !== 'default' ? navegar(-1) : navegar(rutaEntrenamientos()))

  return (
    <div className="-mb-4">
      <FotoDeEntrenamiento
        {...fotoPortada}
        categoria={fotoPortada.categoria ?? 'fuerza-cuerpo-completo'}
        alt=""
        decorativa
        prioridad
        sizes="(min-width: 480px) 480px, 100vw"
        className="-mx-4 -mt-4 text-white [background-color:#07566D]"
      >
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(7_86_109/0.35)_0%,rgb(7_86_109/0.45)_40%,rgb(8_28_34/0.86)_100%)]"
        />
        <div className="px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-12">
          <button
            type="button"
            onClick={volver}
            aria-label="Volver"
            className="-ml-1 flex size-11 items-center justify-center rounded-full border border-white/50 text-white active:scale-95"
          >
            <ChevronLeft aria-hidden className="size-5" strokeWidth={2} />
          </button>
          <p className="mt-10 text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{etiquetaPeriodo}</p>
          <h1 className="mt-1 font-display text-[44px] leading-none font-light">Historial</h1>
          {entradas.length > 0 && !error && !cargando && (
            <section aria-label="Resumen" className="mt-5 grid grid-cols-[1.3fr_1.3fr_1fr] gap-2">
              <CifraVidrio valor={textoNumero(totales.completados, 0)} etiqueta={totales.completados === 1 ? 'entrenamiento' : 'entrenamientos'} />
              <CifraVidrio valor={totales.tiempoMs > 0 ? textoTiempo(totales.tiempoMs) : null} etiqueta="entrenando" />
              <CifraVidrio valor={textoNumero(promedioSemanal(totales.completados, rango), 1)} etiqueta="por semana" />
            </section>
          )}
        </div>
      </FotoDeEntrenamiento>

      <div className="relative -mx-4 -mt-7 min-h-[50dvh] rounded-t-[28px] bg-superficie px-4 pt-5 pb-8">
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
          <div className="animate-aparecer space-y-5">
            <div className="flex gap-2">
              <FiltroHistorial etiqueta="Período" valor={periodo} opciones={PERIODOS} alCambiar={(p) => cambiar({ periodo: p })} />
              <FiltroHistorial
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
                  <button type="button" onClick={() => cambiar({ periodo: null, programa: null })} className="text-[15px] underline underline-offset-4">
                    Ver todo el historial
                  </button>
                }
              />
            ) : (
              meses.map((g) => (
                <section key={g.mes} aria-labelledby={`mes-${g.mes}`}>
                  <EncabezadoMes id={`mes-${g.mes}`} mes={g.mes} entradas={g.entradas} anioActual={hoy.getFullYear()} />
                  <ul className="divide-y divide-linea border-t border-linea" aria-labelledby={`mes-${g.mes}`}>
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
    </div>
  )
}
