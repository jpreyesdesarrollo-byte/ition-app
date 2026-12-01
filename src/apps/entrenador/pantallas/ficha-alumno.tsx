import * as React from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { GraficoLinea } from '@/core/ui/graficos/grafico-linea'
import { tiempoTotalMs } from '@/domain/hibrido/ejecucion'
import type { FichaCompetitiva, Nivel } from '@/domain/hibrido/modelos'
import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { cumplimiento, evolucionMovimiento } from '@/domain/hibrido/seguimiento'
import { CampoArea, CampoTexto, Selector } from '@/features/hibrido/constructor/campos'
import { ETIQUETA_NIVEL, reloj, tiempo } from '@/features/hibrido/formato'
import {
  useAsignacionesDelEntrenador,
  useClientesDelEntrenador,
  useEjecucionesDelCliente,
  useEntrenadorActual,
  useFichaCompetitiva,
  useGuardarHibrido,
  usePlanes,
} from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, esFechaISO, fechaCorta, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'

/** Ficha del alumno: sesiones por bloques, seguimiento y objetivo competitivo (opcional). */
export default function FichaAlumno() {
  const { clienteId = '' } = useParams()
  const entrenador = useEntrenadorActual()
  const clientes = useClientesDelEntrenador(entrenador.data)
  const asignaciones = useAsignacionesDelEntrenador(entrenador.data)
  const planes = usePlanes(entrenador.data)
  const ejecuciones = useEjecucionesDelCliente(clienteId)
  const ficha = useFichaCompetitiva(clienteId)
  const [movimiento, setMovimiento] = React.useState('hx-carrera')
  const hoy = aFechaISO(new Date())

  const error = clientes.isError || asignaciones.isError || planes.isError || ejecuciones.isError || ficha.isError
  if (error) return <EstadoError alReintentar={() => void ejecuciones.refetch()} />
  if (clientes.isPending || asignaciones.isPending || planes.isPending || ejecuciones.isPending || ficha.isPending) return <EstadoCarga />
  const cliente = clientes.data.find((c) => c.id === clienteId)
  if (!cliente) {
    return (
      <EstadoVacio
        titulo="No encontramos este alumno"
        accion={
          <Link to="/entrenador/alumnos" className="text-[15px] underline underline-offset-4">
            Volver a los alumnos
          </Link>
        }
      />
    )
  }

  const suyas = asignaciones.data.filter((a) => a.clienteId === cliente.id && a.estado === 'programada').sort((a, b) => b.fecha.localeCompare(a.fecha))
  const completadas = ejecuciones.data.filter((e) => e.estado === 'completada')
  const c = cumplimiento(suyas, ejecuciones.data, hoy)
  const titulo = (planId: string) => planes.data.find((p) => p.id === planId)?.titulo || 'Sesión'
  const puntosTotal = completadas.map((e) => ({ x: desdeFechaISO(e.fecha).getTime(), y: Math.round(tiempoTotalMs(e, new Date()) / 1000), fecha: fechaCorta(e.fecha) }))
  const puntosMov = evolucionMovimiento(ejecuciones.data, movimiento, 'segundos').map((p) => ({ x: desdeFechaISO(p.fecha).getTime(), y: p.valor, fecha: fechaCorta(p.fecha) }))
  const conDatos = MOVIMIENTOS_HIBRIDOS.filter((m) => evolucionMovimiento(ejecuciones.data, m.id, 'segundos').length > 0)

  return (
    <div>
      <Link to="/entrenador/alumnos" className="inline-flex items-center gap-1.5 text-[14px] text-tinta-suave hover:text-tinta">
        <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
        Alumnos
      </Link>
      <h1 className="mt-3 text-[32px] leading-tight font-semibold tracking-[-0.025em]">{cliente.nombre}</h1>
      {cliente.objetivo && <p className="mt-1 text-[15px] text-tinta-suave">{cliente.objetivo}</p>}

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="titulo-sesiones-alumno">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-sesiones-alumno" className="text-[18px] font-semibold">
                Sesiones por bloques
              </h2>
              <p className="text-[13.5px] text-tinta-suave">
                Cumplimiento: <span className="font-semibold text-tinta">{c.completadas}</span> de {c.asignadas} hasta hoy
              </p>
            </div>
            {suyas.length === 0 ? (
              <p className="mt-3 text-[14px] text-tinta-suave">Todavía no tiene sesiones asignadas.</p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-[16px] border border-linea">
                <table className="w-full min-w-[620px] text-left text-[14px]">
                  <thead className="border-b border-linea text-[12.5px] text-tinta-suave">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Fecha</th>
                      <th className="px-3 py-2.5 font-medium">Sesión</th>
                      <th className="px-3 py-2.5 font-medium">Estado</th>
                      <th className="px-3 py-2.5 font-medium">Tiempo</th>
                      <th className="px-3 py-2.5 font-medium">RPE</th>
                      <th className="px-4 py-2.5 font-medium" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-linea">
                    {suyas.map((a) => {
                      const e = ejecuciones.data.filter((x) => x.asignacionId === a.id && x.estado !== 'abandonada').sort((x, y) => y.actualizadaEn.localeCompare(x.actualizadaEn))[0]
                      const estado =
                        e?.estado === 'completada' ? 'Completada' : e?.estado === 'en_curso' ? 'En curso' : a.fecha > hoy ? 'Programada' : a.fecha === hoy ? 'Hoy' : 'No registrada'
                      return (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {conMayuscula(nombreDia(desdeFechaISO(a.fecha), 'short'))} {fechaDiaMes(a.fecha)}
                          </td>
                          <td className="px-3 py-2.5">
                            <Link to={`/entrenador/sesiones/${a.planId}`} className="font-medium underline-offset-4 hover:underline">
                              {titulo(a.planId)}
                            </Link>
                          </td>
                          <td className={cn('px-3 py-2.5', estado === 'Completada' ? 'text-hecho' : estado === 'No registrada' ? 'text-tinta-tenue' : 'text-tinta-suave')}>{estado}</td>
                          <td className="px-3 py-2.5 tabular-nums">{e?.estado === 'completada' ? reloj(tiempoTotalMs(e, new Date())) : '—'}</td>
                          <td className="px-3 py-2.5 tabular-nums">{e?.rpe ?? '—'}</td>
                          <td className="px-4 py-2.5 text-right">
                            {e?.estado === 'completada' && (
                              <Link to={`/entrenador/ejecuciones/${e.id}`} className="text-[13.5px] font-medium underline underline-offset-4">
                                {e.revision ? 'Ver revisión' : 'Revisar'}
                              </Link>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="titulo-seguimiento">
            <h2 id="titulo-seguimiento" className="text-[18px] font-semibold">
              Seguimiento
            </h2>
            {completadas.length < 2 ? (
              <p className="mt-2 text-[14px] text-tinta-suave">La evolución aparece cuando haya al menos dos sesiones completadas con tiempos registrados.</p>
            ) : (
              <div className="mt-3 grid gap-6 lg:grid-cols-2">
                <div className="rounded-[16px] border border-linea p-4">
                  <h3 className="text-[14px] font-semibold">Tiempo total por sesión</h3>
                  <GraficoLinea puntos={puntosTotal} etiqueta="Tiempo total por sesión" formatoValor={(v) => tiempo(v)} formatoEje={(x) => fechaCorta(aFechaISO(new Date(x)))} alto={200} />
                </div>
                <div className="rounded-[16px] border border-linea p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[14px] font-semibold">Tiempo registrado por movimiento</h3>
                    <Selector
                      etiqueta="Movimiento"
                      oculta
                      valor={movimiento}
                      opciones={(conDatos.length ? conDatos : MOVIMIENTOS_HIBRIDOS.slice(0, 1)).map((m) => ({ valor: m.id, texto: m.nombre }))}
                      alCambiar={setMovimiento}
                      className="w-[170px]"
                    />
                  </div>
                  {puntosMov.length >= 2 ? (
                    <GraficoLinea puntos={puntosMov} etiqueta="Tiempo por movimiento" formatoValor={(v) => tiempo(v)} formatoEje={(x) => fechaCorta(aFechaISO(new Date(x)))} alto={200} />
                  ) : (
                    <p className="mt-6 text-[13.5px] text-tinta-suave">Sin tiempos registrados suficientes para este movimiento.</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        <FormularioCompetitivo key={ficha.data?.actualizadaEn ?? 'nueva'} clienteId={cliente.id} inicial={ficha.data ?? null} />
      </div>
    </div>
  )
}

function FormularioCompetitivo({ clienteId, inicial }: { clienteId: string; inicial: FichaCompetitiva | null }) {
  const guardar = useGuardarHibrido()
  const { avisar } = useAvisos()
  const [f, setF] = React.useState({
    objetivo: inicial?.objetivo ?? '',
    fechaPrevista: inicial?.fechaPrevista ?? '',
    nivel: (inicial?.nivel ?? 'sin') as Nivel | 'sin',
    division: inicial?.division ?? '',
    notas: inicial?.notas ?? '',
  })
  const fechaValida = !f.fechaPrevista || esFechaISO(f.fechaPrevista)

  const enviar = async () => {
    await guardar.ficha({
      clienteId,
      objetivo: f.objetivo.trim() || null,
      fechaPrevista: f.fechaPrevista || null,
      nivel: f.nivel === 'sin' ? null : f.nivel,
      division: f.division.trim() || null,
      notas: f.notas.trim() || null,
      actualizadaEn: new Date().toISOString(),
    })
    avisar('Objetivo competitivo guardado.')
  }

  return (
    <section aria-labelledby="titulo-competitivo" className="h-fit rounded-[18px] border border-linea p-5">
      <h2 id="titulo-competitivo" className="text-[16px] font-semibold">
        Objetivo competitivo
      </h2>
      <p className="mt-0.5 text-[13px] text-tinta-suave">Opcional. No hace falta para el entrenamiento habitual.</p>
      <div className="mt-4 space-y-3">
        <CampoTexto etiqueta="Objetivo" valor={f.objetivo} placeholder="Por ejemplo: primera carrera híbrida" alCambiar={(objetivo) => setF((x) => ({ ...x, objetivo }))} />
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-tinta-suave">Fecha prevista</span>
          <input
            type="date"
            value={f.fechaPrevista}
            onChange={(ev) => {
              const fechaPrevista = ev.currentTarget.value
              setF((x) => ({ ...x, fechaPrevista }))
            }}
            className="h-10 w-full rounded-[10px] border border-linea-fuerte px-3 text-[14.5px] outline-none focus:border-tinta"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Selector<Nivel | 'sin'>
            etiqueta="Nivel"
            valor={f.nivel}
            opciones={[{ valor: 'sin', texto: 'Sin indicar' }, ...(['inicial', 'intermedio', 'avanzado'] as const).map((n) => ({ valor: n, texto: ETIQUETA_NIVEL[n] }))]}
            alCambiar={(nivel) => setF((x) => ({ ...x, nivel }))}
          />
          <CampoTexto etiqueta="División objetivo" valor={f.division} max={80} placeholder="Open, Pro…" alCambiar={(division) => setF((x) => ({ ...x, division }))} />
        </div>
        <CampoArea etiqueta="Notas" valor={f.notas} alCambiar={(notas) => setF((x) => ({ ...x, notas }))} />
        <Boton ancho tamano="chico" disabled={!fechaValida} onClick={() => void enviar()}>
          Guardar
        </Boton>
      </div>
    </section>
  )
}
