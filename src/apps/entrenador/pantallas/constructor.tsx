import * as React from 'react'
import { ArrowLeft, CalendarPlus, Check, Eye, LayoutTemplate, Plus, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { Dialogo } from '@/core/ui/dialogo'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { Segmentado } from '@/core/ui/segmentado'
import type { AsignacionHibrida, Bloque, Modalidad, MovimientoBiblioteca, Nivel, SesionPlanificada, TipoBloque } from '@/domain/hibrido/modelos'
import {
  actualizarBloque,
  actualizarPaso,
  agregarBloque,
  agregarPaso,
  cambiarTipoBloque,
  duplicarBloque,
  duracionPlan,
  eliminarBloque,
  eliminarPaso,
  ETIQUETA_MODALIDAD,
  ETIQUETA_TIPO_BLOQUE,
  moverBloque,
  moverPaso,
  nuevoBloque,
  nuevoPaso,
  validarPlan,
} from '@/domain/hibrido/plan'
import type { Cliente } from '@/domain/modelos'
import { DialogoAsignar } from '@/features/hibrido/constructor/asignar'
import { CampoArea, CampoTexto, Selector } from '@/features/hibrido/constructor/campos'
import { EditorBloque, TIPOS_BLOQUE, type CambiosPaso } from '@/features/hibrido/constructor/editor-bloque'
import { SelectorMovimientos } from '@/features/hibrido/constructor/selector-movimientos'
import { crearDesde } from '@/features/hibrido/crear'
import { ETIQUETA_NIVEL } from '@/features/hibrido/formato'
import { IconoBloque } from '@/features/hibrido/iconos'
import { ResumenSesionHibrida } from '@/features/hibrido/resumen-sesion'
import {
  useAsignacionesDelEntrenador,
  useBiblioteca,
  useClientesDelEntrenador,
  useEntrenadorActual,
  useGuardarHibrido,
  usePlan,
} from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'
import { nuevoId } from '@/lib/ids'

/**
 * Constructor de sesiones por bloques (escritorio). Lo que se edita se
 * guarda solo en el dispositivo a los pocos instantes; la vista previa
 * muestra lo que recibirá el alumno.
 */
export default function Constructor() {
  const { planId = '' } = useParams()
  const plan = usePlan(planId)
  const biblioteca = useBiblioteca()
  const entrenador = useEntrenadorActual()
  const clientes = useClientesDelEntrenador(entrenador.data)

  const marco = (hijos: React.ReactNode) => <div className="mx-auto max-w-[720px] px-6 pt-16">{hijos}</div>
  if (plan.isError || biblioteca.isError || entrenador.isError) return marco(<EstadoError alReintentar={() => void plan.refetch()} />)
  if (plan.isPending || biblioteca.isPending || entrenador.isPending || clientes.isPending) return marco(<EstadoCarga etiqueta="Abriendo la sesión" />)
  if (!plan.data || plan.data.entrenadorId !== entrenador.data) {
    return marco(
      <EstadoVacio
        titulo="No encontramos esta sesión"
        texto="Puede que se haya eliminado."
        accion={
          <Link to="/entrenador" className="text-[15px] underline underline-offset-4">
            Volver a las sesiones
          </Link>
        }
      />,
    )
  }
  return (
    <LimiteErrores clave={planId}>
      <Editor key={plan.data.id} inicial={plan.data} movimientos={biblioteca.data} clientes={clientes.data ?? []} />
    </LimiteErrores>
  )
}

type Guardado = 'al_dia' | 'pendiente' | 'guardando' | 'error'

function Editor({ inicial, movimientos, clientes }: { inicial: SesionPlanificada; movimientos: MovimientoBiblioteca[]; clientes: Cliente[] }) {
  const navegar = useNavigate()
  const { avisar } = useAvisos()
  const guardar = useGuardarHibrido()
  const asignaciones = useAsignacionesDelEntrenador(inicial.entrenadorId)
  const [plan, setPlan] = React.useState(inicial)
  const [estadoGuardado, setEstadoGuardado] = React.useState<Guardado>('al_dia')
  const [selector, setSelector] = React.useState<Bloque | null>(null)
  const [asignando, setAsignando] = React.useState(false)
  const [vistaPrevia, setVistaPrevia] = React.useState(false)
  const [enfocado, setEnfocado] = React.useState<string | null>(null)
  const ultimo = React.useRef(plan)
  const cerrarSelector = React.useCallback(() => setSelector(null), [])
  const cerrarAsignar = React.useCallback(() => setAsignando(false), [])
  const cerrarVista = React.useCallback(() => setVistaPrevia(false), [])

  const problemas = React.useMemo(() => validarPlan(plan), [plan])
  const lista = plan.estado === 'lista' && problemas.length === 0
  const duracion = duracionPlan(plan, movimientos)
  const propias = (asignaciones.data ?? []).filter((a) => a.planId === plan.id && a.estado === 'programada')

  /** Cada cambio pasa por el dominio; si deja la sesión incompleta, vuelve a borrador. */
  const cambiar = React.useCallback((f: (p: SesionPlanificada) => SesionPlanificada) => {
    setPlan((previo) => {
      const siguiente = f(previo)
      if (siguiente === previo) return previo
      const estado = siguiente.estado === 'lista' && validarPlan(siguiente).length > 0 ? 'borrador' : siguiente.estado
      return { ...siguiente, estado, version: previo.version + 1, actualizadaEn: new Date().toISOString() }
    })
    setEstadoGuardado('pendiente')
  }, [])

  // Guardado automático, al rato de dejar de editar (y al salir de la pantalla).
  React.useEffect(() => {
    ultimo.current = plan
    if (estadoGuardado !== 'pendiente') return
    const t = window.setTimeout(() => {
      setEstadoGuardado('guardando')
      guardar.plan(plan).then(
        () => setEstadoGuardado((e) => (e === 'guardando' ? 'al_dia' : e)),
        () => setEstadoGuardado('error'),
      )
    }, 700)
    return () => window.clearTimeout(t)
  }, [plan, estadoGuardado, guardar])
  React.useEffect(
    () => () => {
      void guardar.plan(ultimo.current)
    },
    [guardar],
  )

  const asegurarGuardado = async () => {
    setEstadoGuardado('guardando')
    await guardar.plan(ultimo.current)
    setEstadoGuardado('al_dia')
  }

  const marcarLista = () => cambiar((p) => ({ ...p, estado: p.estado === 'lista' ? 'borrador' : 'lista' }))

  const guardarComoPlantilla = async () => {
    const copia = crearDesde(plan, { entrenadorId: plan.entrenadorId, esPlantilla: true })
    await guardar.plan(copia)
    avisar('Se guardó como plantilla. La encontrás en Plantillas.')
  }
  const usarPlantilla = async () => {
    await asegurarGuardado()
    const copia = crearDesde(plan, { entrenadorId: plan.entrenadorId, esPlantilla: false })
    await guardar.plan(copia)
    navegar(`/entrenador/sesiones/${copia.id}`)
  }
  const asignar = async (nuevas: AsignacionHibrida[]) => {
    await guardar.plan({ ...ultimo.current, estado: 'lista' })
    setPlan((p) => ({ ...p, estado: 'lista' }))
    setEstadoGuardado('al_dia')
    await guardar.asignaciones(nuevas)
    setAsignando(false)
    avisar(nuevas.length === 1 ? 'Sesión asignada.' : `Sesión asignada a ${nuevas.length} alumnos.`)
  }
  const quitarAsignacion = async (a: AsignacionHibrida) => {
    await guardar.asignaciones([{ ...a, estado: 'cancelada' }])
    avisar('Se quitó la sesión de ese día.')
  }

  const agregarDeTipo = (tipo: TipoBloque) => {
    const bloque = nuevoBloque(nuevoId(), tipo)
    cambiar((p) => agregarBloque(p, bloque))
    setEnfocado(bloque.id)
  }

  const volverA = plan.esPlantilla ? '/entrenador/plantillas' : '/entrenador'
  const nombreCliente = (id: string) => clientes.find((c) => c.id === id)?.nombre ?? 'Alumno'

  return (
    <div className="min-h-dvh bg-fondo">
      <header className="sticky top-0 z-30 border-b border-linea bg-fondo/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-5 lg:px-8">
          <Link to={volverA} onClick={() => void guardar.plan(ultimo.current)} className="flex h-10 items-center gap-1.5 rounded-[10px] px-2 text-[14px] text-tinta-suave hover:bg-tarjeta hover:text-tinta">
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
            {plan.esPlantilla ? 'Plantillas' : 'Sesiones'}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{plan.titulo.trim() || (plan.esPlantilla ? 'Plantilla sin título' : 'Sesión sin título')}</p>
            <p className="flex items-center gap-2 text-[12.5px] text-tinta-suave">
              <span className={cn('font-medium', lista ? 'text-hecho' : 'text-aviso')}>{plan.esPlantilla ? 'Plantilla' : lista ? 'Lista' : 'Borrador'}</span>
              <span aria-hidden>·</span>
              <span>{ETIQUETA_MODALIDAD[plan.modalidad]}</span>
              <span aria-hidden>·</span>
              <span role="status">
                {estadoGuardado === 'error' ? 'No se pudo guardar' : estadoGuardado === 'al_dia' ? 'Guardado en este dispositivo' : 'Guardando…'}
              </span>
            </p>
          </div>
          <Boton tamano="chico" variante="secundario" className="border-linea-fuerte xl:hidden" onClick={() => setVistaPrevia(true)}>
            <Eye aria-hidden />
            Vista previa
          </Boton>
          {plan.esPlantilla ? (
            <Boton tamano="chico" onClick={() => void usarPlantilla()}>
              Usar esta plantilla
            </Boton>
          ) : (
            <>
              <Boton tamano="chico" variante="secundario" className="hidden border-linea-fuerte md:inline-flex" onClick={() => void guardarComoPlantilla()}>
                <LayoutTemplate aria-hidden />
                Guardar como plantilla
              </Boton>
              <Boton tamano="chico" onClick={() => setAsignando(true)}>
                <CalendarPlus aria-hidden />
                Asignar
              </Boton>
            </>
          )}
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 pt-6 pb-20 lg:px-8 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <section aria-labelledby="titulo-datos" className="rounded-[18px] border border-linea p-5">
            <h2 id="titulo-datos" className="text-[16px] font-semibold">
              Datos de la sesión
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <CampoTexto etiqueta="Título" valor={plan.titulo} placeholder="Por ejemplo: HYROX Conditioning" alCambiar={(titulo) => cambiar((p) => ({ ...p, titulo }))} />
              <CampoTexto etiqueta="Subtítulo" valor={plan.subtitulo ?? ''} placeholder="Preparación HYROX" alCambiar={(v) => cambiar((p) => ({ ...p, subtitulo: v || null }))} />
              <div>
                <p id="titulo-modalidad" className="mb-1 text-[12.5px] font-medium text-tinta-suave">
                  Modalidad
                </p>
                <Segmentado<Modalidad>
                  etiquetadoPor="titulo-modalidad"
                  valor={plan.modalidad}
                  opciones={(['strength', 'hybrid', 'mixed'] as const).map((m) => ({ valor: m, etiqueta: ETIQUETA_MODALIDAD[m] }))}
                  alCambiar={(modalidad) => cambiar((p) => ({ ...p, modalidad }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <CampoTexto etiqueta="Foco" valor={plan.foco ?? ''} placeholder="Resistencia + fuerza" max={80} alCambiar={(v) => cambiar((p) => ({ ...p, foco: v || null }))} />
                <Selector<Nivel | 'sin'>
                  etiqueta="Nivel"
                  valor={plan.nivel ?? 'sin'}
                  opciones={[{ valor: 'sin', texto: 'Sin indicar' }, ...(['inicial', 'intermedio', 'avanzado'] as const).map((n) => ({ valor: n, texto: ETIQUETA_NIVEL[n] }))]}
                  alCambiar={(v) => cambiar((p) => ({ ...p, nivel: v === 'sin' ? null : v }))}
                />
              </div>
              <CampoArea
                etiqueta="Indicaciones para el alumno"
                valor={plan.instrucciones ?? ''}
                placeholder="Lo que tiene que tener en cuenta en esta sesión."
                alCambiar={(v) => cambiar((p) => ({ ...p, instrucciones: v || null }))}
                className="md:col-span-2"
              />
            </div>
            {plan.configuracionCarrera && (
              <div className="mt-4 border-t border-linea pt-4">
                <h3 className="text-[14px] font-semibold">Reglas de la simulación</h3>
                <p className="mt-0.5 text-[12.5px] text-tinta-suave">Cargas y alturas dependen de la división y del reglamento vigente: la app no las completa.</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <CampoTexto
                    etiqueta="División"
                    valor={plan.configuracionCarrera.division ?? ''}
                    placeholder="Por ejemplo: Open"
                    alCambiar={(v) => cambiar((p) => ({ ...p, configuracionCarrera: { ...p.configuracionCarrera, division: v || null } }))}
                  />
                  <CampoTexto
                    etiqueta="Reglamento (edición)"
                    valor={plan.configuracionCarrera.reglamento ?? ''}
                    placeholder="Por ejemplo: 25/26"
                    alCambiar={(v) => cambiar((p) => ({ ...p, configuracionCarrera: { ...p.configuracionCarrera, reglamento: v || null } }))}
                  />
                  <CampoTexto
                    etiqueta="Notas"
                    valor={plan.configuracionCarrera.notas ?? ''}
                    alCambiar={(v) => cambiar((p) => ({ ...p, configuracionCarrera: { ...p.configuracionCarrera, notas: v || null } }))}
                  />
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="titulo-bloques" className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 id="titulo-bloques" className="text-[20px] font-semibold tracking-[-0.02em]">
                  Bloques
                </h2>
                <p className="text-[13px] text-tinta-suave">
                  {plan.bloques.length} {plan.bloques.length === 1 ? 'bloque' : 'bloques'}
                  {duracion.minutos > 0 && ` · ${duracion.estimada ? 'duración estimada ≈ ' : ''}${duracion.minutos} min`}
                </p>
              </div>
            </div>

            {plan.bloques.length === 0 && (
              <p className="rounded-[18px] border border-dashed border-linea-fuerte px-6 py-10 text-center text-[14.5px] text-tinta-suave">
                Empezá agregando un bloque: calentamiento, circuito, fuerza, intervalos…
              </p>
            )}
            {plan.bloques.map((b, i) => (
              <EditorBloque
                key={b.id}
                bloque={b}
                numero={i + 1}
                total={plan.bloques.length}
                movimientos={movimientos}
                problemas={problemas.filter((x) => x.bloqueId === b.id)}
                enfocado={enfocado === b.id}
                alEnfocar={() => setEnfocado(b.id)}
                alCambiar={(c) => cambiar((p) => actualizarBloque(p, b.id, c))}
                alCambiarTipo={(t) => cambiar((p) => cambiarTipoBloque(p, b.id, t))}
                alMover={(d) => cambiar((p) => moverBloque(p, b.id, d))}
                alDuplicar={() => cambiar((p) => duplicarBloque(p, b.id, nuevoId))}
                alEliminar={() => cambiar((p) => eliminarBloque(p, b.id))}
                alAgregarMovimiento={() => setSelector(b)}
                alCambiarPaso={(pasoId, c: CambiosPaso) => cambiar((p) => actualizarPaso(p, b.id, pasoId, c))}
                alMoverPaso={(pasoId, d) => cambiar((p) => moverPaso(p, b.id, pasoId, d))}
                alEliminarPaso={(pasoId) => cambiar((p) => eliminarPaso(p, b.id, pasoId))}
              />
            ))}

            <div className="rounded-[18px] border border-dashed border-linea-fuerte p-4">
              <p className="flex items-center gap-1.5 text-[13.5px] font-medium">
                <Plus aria-hidden className="size-4" strokeWidth={2} />
                Agregar bloque
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TIPOS_BLOQUE.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => agregarDeTipo(t)}
                    className="flex h-9 items-center gap-2 rounded-full border border-linea px-3.5 text-[13.5px] hover:border-linea-fuerte"
                  >
                    <IconoBloque tipo={t} className="size-4" />
                    {ETIQUETA_TIPO_BLOQUE[t]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section aria-labelledby="titulo-estado" className="rounded-[18px] border border-linea p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="titulo-estado" className="text-[16px] font-semibold">
                  {problemas.length === 0 ? 'La sesión está completa' : 'Falta completar'}
                </h2>
                {problemas.length === 0 && !plan.esPlantilla && (
                  <p className="text-[13px] text-tinta-suave">{lista ? 'Marcada como lista para asignar.' : 'Marcala como lista o asignala directamente.'}</p>
                )}
              </div>
              {!plan.esPlantilla && (
                <Boton tamano="chico" variante={lista ? 'secundario' : 'primario'} className={cn(lista && 'border-linea-fuerte')} disabled={problemas.length > 0} onClick={marcarLista}>
                  {lista ? 'Volver a borrador' : (
                    <>
                      <Check aria-hidden />
                      Marcar como lista
                    </>
                  )}
                </Boton>
              )}
            </div>
            {problemas.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {problemas.map((x, i) => (
                  <li key={i} className="flex gap-2 text-[13.5px] text-peligro">
                    <span aria-hidden>•</span>
                    {x.bloqueId ? (
                      <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setEnfocado(x.bloqueId!)}>
                        {x.mensaje}
                      </button>
                    ) : (
                      x.mensaje
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!plan.esPlantilla && (
            <section aria-labelledby="titulo-asignada" className="rounded-[18px] border border-linea p-5">
              <h2 id="titulo-asignada" className="text-[16px] font-semibold">
                Asignada a
              </h2>
              {propias.length === 0 ? (
                <p className="mt-1 text-[13.5px] text-tinta-suave">Todavía no la asignaste.</p>
              ) : (
                <ul className="mt-2 divide-y divide-linea">
                  {propias.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 py-2 text-[14px]">
                      <span className="flex-1">
                        <span className="font-medium">{nombreCliente(a.clienteId)}</span>
                        <span className="text-tinta-suave">
                          {' '}
                          · {conMayuscula(nombreDia(desdeFechaISO(a.fecha), 'short'))} {fechaDiaMes(a.fecha)}
                          {a.fecha < aFechaISO(new Date()) && ' (pasada)'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void quitarAsignacion(a)}
                        aria-label={`Quitar la asignación de ${nombreCliente(a.clienteId)} del ${fechaDiaMes(a.fecha)}`}
                        className="flex size-8 items-center justify-center rounded-[8px] text-tinta-suave hover:bg-tarjeta hover:text-peligro"
                      >
                        <X aria-hidden className="size-4" strokeWidth={2} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside aria-label="Vista previa del alumno" className="hidden xl:block">
          <div className="sticky top-24">
            <VistaPrevia plan={plan} movimientos={movimientos} />
          </div>
        </aside>
      </div>

      {selector && (
        <SelectorMovimientos
          movimientos={movimientos}
          destino={selector.titulo || ETIQUETA_TIPO_BLOQUE[selector.tipo]}
          alCerrar={cerrarSelector}
          alAgregar={(m) => cambiar((p) => agregarPaso(p, selector.id, nuevoPaso(nuevoId(), p.bloques.find((b) => b.id === selector.id)?.tipo ?? selector.tipo, m)))}
        />
      )}
      {asignando &&
        (problemas.length > 0 ? (
          <Dialogo idTitulo="titulo-no-lista" titulo="Todavía no se puede asignar" alCerrar={cerrarAsignar}>
            <p className="text-[14.5px] text-tinta-suave">Completá lo que falta para que el alumno no reciba una sesión incompleta:</p>
            <ul className="mt-3 space-y-1.5 text-[14px] text-peligro">
              {problemas.map((x, i) => (
                <li key={i}>• {x.mensaje}</li>
              ))}
            </ul>
          </Dialogo>
        ) : (
          <DialogoAsignar clientes={clientes} planId={plan.id} entrenadorId={plan.entrenadorId} existentes={propias} alAsignar={asignar} alCerrar={cerrarAsignar} />
        ))}
      {vistaPrevia && (
        <Dialogo idTitulo="titulo-vista-previa" titulo="Vista previa del alumno" alCerrar={cerrarVista}>
          <VistaPrevia plan={plan} movimientos={movimientos} />
        </Dialogo>
      )}
    </div>
  )
}

/** Lo que verá el alumno, en un marco de celular. */
function VistaPrevia({ plan, movimientos }: { plan: SesionPlanificada; movimientos: MovimientoBiblioteca[] }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-medium text-tinta-suave">
        <Eye aria-hidden className="size-3.5" strokeWidth={2} />
        Así la recibe el alumno
      </p>
      <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[36px] border-[6px] border-tinta bg-fondo">
        <div className="sin-barra max-h-[calc(100dvh-11rem)] overflow-y-auto px-4 pt-6 pb-5">
          <ResumenSesionHibrida plan={plan} movimientos={movimientos} etiquetaFecha="Fecha de la asignación" estado={{ texto: 'Listo para empezar', listo: true }} />
          <div className="mt-4">
            <Boton ancho disabled>
              Comenzar entrenamiento
            </Boton>
          </div>
        </div>
      </div>
    </div>
  )
}
