import * as React from 'react'
import { Check, ChevronLeft, ChevronRight, Ellipsis, Info, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { Hoja } from '@/core/ui/hoja'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import {
  duracionCuentaMs,
  progresoEjecucion,
  restanteMs,
  tiempoTotalMs,
  transcurridoMs,
  type CamposResultado,
  type EjecucionHibrida,
  type ItemAmrap,
  type ItemDescanso,
  type ItemEjecucion,
  type ItemPaso,
} from '@/domain/hibrido/ejecucion'
import type { MovimientoBiblioteca } from '@/domain/hibrido/modelos'
import { movimientoPorId } from '@/domain/hibrido/movimientos'
import { ETIQUETA_TIPO_BLOQUE } from '@/domain/hibrido/plan'
import { sesionDisponible } from '@/domain/sesion-activa'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { FichaMovimiento } from '@/features/hibrido/ficha-movimiento'
import { duracionCorta, n, reloj, textoObjetivo } from '@/features/hibrido/formato'
import { IconoMovimiento } from '@/features/hibrido/iconos'
import { useEjecucionHibrida, useTic } from '@/features/hibrido/usar-ejecucion'
import { useBiblioteca, useSesionesHibridasDelCliente, type SesionHibridaDelAlumno } from '@/features/hibrido/usar-hibrido'
import { CampoNumero } from '@/features/sesiones/entrenamiento/fila-serie'
import { cn } from '@/lib/cn'
import { aFechaISO, fechaDiaMes } from '@/lib/fechas'
import { rutaResultadoHibrido, rutaSesionHibrida } from '../rutas'

/**
 * Ejecución de una sesión por bloques (celular). Un ítem por vez: el
 * movimiento con su objetivo bien grande, el reloj, lo que se registra y lo
 * que sigue. Cada acción se guarda en el dispositivo.
 */
export default function EntrenarHibrido() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()

  // El aviso flotante va sobre la barra de acciones de esta pantalla.
  React.useEffect(() => {
    window.scrollTo(0, 0)
    const raiz = document.documentElement
    const anterior = raiz.style.getPropertyValue('--alto-nav')
    raiz.style.setProperty('--alto-nav', '5.25rem')
    return () => raiz.style.setProperty('--alto-nav', anterior)
  }, [])

  return (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4">
        {!enLinea && <AvisoSinConexion />}
        <LimiteErrores clave={pathname}>
          <Datos />
        </LimiteErrores>
      </div>
    </div>
  )
}

function Datos() {
  const { asignacionId = '' } = useParams()
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const sesiones = useSesionesHibridasDelCliente(cliente.data?.id)
  const biblioteca = useBiblioteca()
  const encontrado = sesiones.data?.find((s) => s.asignacion.id === asignacionId)

  if (cliente.isError || sesiones.isError || biblioteca.isError) {
    return (
      <div className="pt-6">
        <EstadoError alReintentar={() => void sesiones.refetch()} />
      </div>
    )
  }
  if (cliente.isPending || sesiones.isPending || biblioteca.isPending) return <Cargando />
  if (!cliente.data || !encontrado) {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="No encontramos esta sesión"
          texto="Puede que tu entrenador la haya quitado."
          accion={
            <Link to="/cliente/entrenamientos" className="text-[15px] underline underline-offset-4">
              Ver mis entrenamientos
            </Link>
          }
        />
      </div>
    )
  }
  // Una sesión de una fecha que todavía no llegó no se entrena, tampoco con la dirección armada a mano.
  if (!sesionDisponible(encontrado.asignacion.fecha, aFechaISO(new Date()))) {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="Todavía no está disponible"
          texto={`Esta sesión se habilita el ${fechaDiaMes(encontrado.asignacion.fecha)}. Mientras tanto, podés ver sus bloques.`}
          accion={
            <Link to={rutaSesionHibrida(encontrado.asignacion.id)} className="text-[15px] underline underline-offset-4">
              Ver la sesión
            </Link>
          }
        />
      </div>
    )
  }
  return <Ejecucion clienteId={cliente.data.id} datos={encontrado} movimientos={biblioteca.data} />
}

function Cargando() {
  return (
    <div className="pt-4">
      <EstadoCarga etiqueta="Abriendo el entrenamiento" />
    </div>
  )
}

type Hojas = null | 'pasos' | 'opciones' | 'finalizar' | 'descartar' | { tecnica: MovimientoBiblioteca }

function Ejecucion({ clienteId, datos, movimientos }: { clienteId: string; datos: SesionHibridaDelAlumno; movimientos: MovimientoBiblioteca[] }) {
  const { estado, despachar, esperarGuardado } = useEjecucionHibrida({ clienteId, asignacion: datos.asignacion, plan: datos.plan })
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { avisar } = useAvisos()
  const [hoja, setHoja] = React.useState<Hojas>(null)
  const cerrarHoja = React.useCallback(() => setHoja(null), [])
  const e = estado.tipo === 'lista' ? estado.ejecucion : null
  useTic(!!e && e.estado === 'en_curso' && !e.pausada)

  const indice = e?.indiceActual ?? 0
  React.useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [indice])

  if (estado.tipo === 'error') {
    return (
      <div className="pt-6">
        <EstadoError texto={estado.mensaje} alReintentar={() => window.location.reload()} />
      </div>
    )
  }
  if (!e) return <Cargando />

  const resumen = rutaSesionHibrida(datos.asignacion.id)
  if (e.estado !== 'en_curso') {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="Esta sesión ya está registrada"
          texto="La terminaste en esta fecha."
          accion={
            <Link to={rutaResultadoHibrido(e.id)} className="text-[15px] underline underline-offset-4">
              Ver los resultados
            </Link>
          }
        />
      </div>
    )
  }

  const ahora = new Date()
  const item = e.items[indice]!
  const progreso = progresoEjecucion(e)
  const pendientes = progreso.total - progreso.completados
  const todoHecho = e.items.every((i) => e.resultados[i.clave])
  const volver = () => (ubicacion.key !== 'default' ? navegar(-1) : navegar(resumen))

  const finalizar = async () => {
    despachar({ tipo: 'sesion.finalizar' })
    await esperarGuardado()
    navegar(rutaResultadoHibrido(e.id), { replace: true })
  }
  const descartar = async () => {
    despachar({ tipo: 'sesion.descartar' })
    await esperarGuardado()
    avisar('Se descartó la sesión. No quedó registrada.')
    navegar(resumen, { replace: true })
  }
  const pedirFinalizar = () => (pendientes > 0 ? setHoja('finalizar') : void finalizar())
  const verTecnica = (movimientoId: string) => {
    const m = movimientoPorId(movimientos, movimientoId)
    if (m) setHoja({ tecnica: m })
  }

  return (
    <>
      <div className="pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
        <Encabezado e={e} ahora={ahora} titulo={datos.plan.titulo} alVolver={volver} alOpciones={() => setHoja('opciones')} />

        {e.pausada && (
          <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-[12px] bg-tarjeta py-2 text-[13.5px] font-medium">
            <Pause aria-hidden className="size-3.5 fill-current" />
            Entrenamiento en pausa
          </p>
        )}

        {todoHecho ? (
          <div className="mt-6 rounded-[18px] border border-linea px-5 py-8 text-center">
            <p className="text-[22px] font-bold tracking-[-0.02em]">Completaste todos los bloques</p>
            <p className="mt-1.5 text-[14.5px] text-tinta-suave">Tiempo total: {reloj(tiempoTotalMs(e, ahora))}</p>
            <Boton ancho className="mt-5" onClick={() => void finalizar()}>
              Finalizar entrenamiento
            </Boton>
          </div>
        ) : (
          <ItemActual key={item.clave} e={e} item={item} ahora={ahora} movimientos={movimientos} despachar={despachar} alTecnica={verTecnica} />
        )}

        {!todoHecho && <QueSigue e={e} />}
      </div>

      <BarraAcciones
        pausada={e.pausada}
        puedeAnterior={indice > 0}
        esUltimo={indice === e.items.length - 1}
        alAnterior={() => despachar({ tipo: 'item.ir', indice: indice - 1 })}
        alPausa={() => despachar({ tipo: 'pausa.alternar' })}
        alSiguiente={() => (indice === e.items.length - 1 ? pedirFinalizar() : despachar({ tipo: 'item.ir', indice: indice + 1 }))}
      />

      {hoja === 'pasos' && (
        <HojaPasos
          e={e}
          alCerrar={cerrarHoja}
          alElegir={(i) => {
            despachar({ tipo: 'item.ir', indice: i })
            cerrarHoja()
          }}
        />
      )}
      {hoja === 'opciones' && (
        <Hoja idTitulo="titulo-opciones-hibrido" titulo="Opciones" alCerrar={cerrarHoja}>
          <div className="mt-4 space-y-2">
            <Boton ancho variante="secundario" onClick={() => setHoja('pasos')}>
              Ver todos los pasos
            </Boton>
            <Boton ancho onClick={pedirFinalizar}>
              Finalizar entrenamiento
            </Boton>
            <Boton
              ancho
              variante="secundario"
              className="border-linea-fuerte text-peligro hover:bg-transparent hover:text-peligro"
              onClick={() => setHoja('descartar')}
            >
              Descartar sesión
            </Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'finalizar' && (
        <Hoja idTitulo="titulo-finalizar-hibrido" titulo="¿Finalizar el entrenamiento?" alCerrar={cerrarHoja}>
          <p className="mt-2 text-[15px] leading-relaxed text-tinta-suave">
            {pendientes === 1 ? 'Queda 1 paso sin registrar.' : `Quedan ${pendientes} pasos sin registrar.`} Se guarda lo que hiciste; lo pendiente
            queda sin hacer.
          </p>
          <div className="mt-4 space-y-2">
            <Boton ancho onClick={() => void finalizar()}>
              Finalizar igual
            </Boton>
            <Boton ancho variante="secundario" onClick={cerrarHoja}>
              Seguir entrenando
            </Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'descartar' && (
        <Hoja idTitulo="titulo-descartar-hibrido" titulo="¿Descartar la sesión?" alCerrar={cerrarHoja}>
          <p className="mt-2 text-[15px] leading-relaxed text-tinta-suave">Lo que registraste en esta sesión no se va a guardar.</p>
          <div className="mt-4 space-y-2">
            <Boton ancho className="bg-peligro text-white hover:bg-peligro" onClick={() => void descartar()}>
              Descartar
            </Boton>
            <Boton ancho variante="secundario" onClick={cerrarHoja}>
              Seguir entrenando
            </Boton>
          </div>
        </Hoja>
      )}
      {hoja && typeof hoja === 'object' && <FichaMovimiento movimiento={hoja.tecnica} alCerrar={cerrarHoja} />}
    </>
  )
}

// ── Encabezado y progreso ────────────────────────────────────────────────

function contexto(e: EjecucionHibrida, item: ItemEjecucion): string {
  const bloque = e.plan.bloques[item.bloqueIndice]
  const nombre = bloque?.titulo.trim() || (bloque ? ETIQUETA_TIPO_BLOQUE[bloque.tipo] : '')
  if (item.tipo === 'amrap') return `${nombre} · AMRAP`
  if (item.tipo === 'paso' && item.serie) return `${nombre} · Serie ${item.serie} de ${item.series}`
  if (bloque?.tipo === 'intervals' && item.ronda) return `${nombre} · Intervalo ${item.ronda} de ${item.rondas}`
  if (item.ronda && item.rondas) return `${nombre} · Ronda ${item.ronda} de ${item.rondas}`
  return nombre
}

function Encabezado({ e, ahora, titulo, alVolver, alOpciones }: { e: EjecucionHibrida; ahora: Date; titulo: string; alVolver: () => void; alOpciones: () => void }) {
  const item = e.items[e.indiceActual]!
  const total = e.plan.bloques.length
  return (
    <header className="pt-[max(env(safe-area-inset-top),0.75rem)] pb-3">
      <div className="flex items-center gap-2">
        <button type="button" onClick={alVolver} aria-label="Volver" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tarjeta text-tinta">
          <ChevronLeft aria-hidden className="size-5" strokeWidth={2.25} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-[17px] leading-tight font-bold tracking-[-0.01em]">{titulo}</h1>
          <p className="text-[12.5px] text-tinta-suave tabular-nums">Tiempo {reloj(tiempoTotalMs(e, ahora))}</p>
        </div>
        <button type="button" onClick={alOpciones} aria-label="Opciones del entrenamiento" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tarjeta text-tinta">
          <Ellipsis aria-hidden className="size-5" strokeWidth={2.25} />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Pasos completados"
          aria-valuemin={0}
          aria-valuemax={progresoEjecucion(e).total}
          aria-valuenow={progresoEjecucion(e).completados}
          className="flex flex-1 gap-1"
        >
          {e.plan.bloques.map((b, bi) => {
            const items = e.items.filter((i) => i.bloqueIndice === bi && i.tipo !== 'descanso')
            const hechos = items.filter((i) => e.resultados[i.clave]).length
            return (
              <span key={b.id} className="h-[5px] flex-1 overflow-hidden rounded-full bg-tarjeta-fuerte">
                <span className="block h-full rounded-full bg-activo transition-[width] duration-300" style={{ width: `${items.length ? (hechos / items.length) * 100 : 0}%` }} />
              </span>
            )
          })}
        </div>
        <p className="shrink-0 text-[12.5px] text-tinta-suave tabular-nums">
          Bloque {item.bloqueIndice + 1} de {total}
        </p>
      </div>
      <p className="mt-2 text-[13.5px] font-medium text-tinta-suave">{contexto(e, item)}</p>
    </header>
  )
}

// ── Ítem actual ──────────────────────────────────────────────────────────

interface PropsItem {
  e: EjecucionHibrida
  item: ItemEjecucion
  ahora: Date
  movimientos: MovimientoBiblioteca[]
  despachar: ReturnType<typeof useEjecucionHibrida>['despachar']
  alTecnica: (movimientoId: string) => void
}

function ItemActual(p: PropsItem) {
  if (p.item.tipo === 'descanso') return <Descanso {...p} item={p.item} />
  if (p.item.tipo === 'amrap') return <Amrap {...p} item={p.item} />
  return <Paso {...p} item={p.item} />
}

function Reloj({ e, item, ahora, despachar, grande }: { e: EjecucionHibrida; item: ItemEjecucion; ahora: Date; despachar: PropsItem['despachar']; grande?: boolean }) {
  const r = e.relojes[item.clave]
  const total = duracionCuentaMs(e, item)
  const corriendo = !!r?.corriendoDesde && !e.pausada
  const ms = total === null ? transcurridoMs(r, ahora) : (restanteMs(e, ahora) ?? 0)
  const cumplido = total !== null && ms === 0
  const hecho = !!e.resultados[item.clave]

  // Aviso discreto al cumplirse el tiempo (una sola vez).
  const avisado = React.useRef(false)
  React.useEffect(() => {
    if (cumplido && !avisado.current) {
      avisado.current = true
      navigator.vibrate?.([120, 80, 120])
    }
  }, [cumplido])

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-[12.5px] text-tinta-suave">{total === null ? 'Tiempo' : cumplido ? 'Tiempo cumplido' : 'Quedan'}</p>
        <p role="timer" aria-live="off" className={cn('font-semibold tracking-[-0.03em] tabular-nums', grande ? 'text-[64px] leading-none' : 'text-[34px] leading-tight', cumplido && 'text-hecho')}>
          {reloj(ms)}
        </p>
      </div>
      {!hecho && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => despachar({ tipo: 'reloj.reiniciar' })}
            disabled={e.pausada}
            aria-label="Reiniciar el reloj"
            className="flex size-11 items-center justify-center rounded-full bg-tarjeta disabled:opacity-40"
          >
            <RotateCcw aria-hidden className="size-[18px]" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => despachar({ tipo: 'reloj.alternar' })}
            disabled={e.pausada}
            aria-label={corriendo ? 'Pausar el reloj' : 'Iniciar el reloj'}
            className="flex size-11 items-center justify-center rounded-full bg-tarjeta disabled:opacity-40"
          >
            {corriendo ? <Pause aria-hidden className="size-[18px] fill-current" /> : <Play aria-hidden className="ml-0.5 size-[18px] fill-current" />}
          </button>
        </div>
      )}
    </div>
  )
}

/** Valores para registrar, inicializados con el objetivo o con lo ya registrado. */
function useValores(e: EjecucionHibrida, item: ItemPaso) {
  const previo = e.resultados[item.clave]
  return React.useState<CamposResultado>(() => ({
    metros: previo?.metros ?? item.objetivo.metros ?? null,
    repeticiones: previo?.repeticiones ?? item.objetivo.repeticiones ?? null,
    cargaKg: previo?.cargaKg ?? (item.conCarga ? (item.objetivo.cargaKg ?? null) : null),
    segundos: previo?.segundos ?? null,
    ritmo: previo?.ritmo ?? null,
  }))
}

function Paso({ e, item, ahora, despachar, alTecnica, movimientos }: PropsItem & { item: ItemPaso }) {
  const m = movimientoPorId(movimientos, item.movimientoId)
  const [valores, setValores] = useValores(e, item)
  const hecho = e.resultados[item.clave]
  const cambiar = (campo: keyof CamposResultado, v: number | string | null) => setValores((x) => ({ ...x, [campo]: v }))
  const esCarrera = m?.tipo === 'carrera' || m?.tipo === 'ergometro'
  const principal = principalDe(item)

  return (
    <section aria-label={item.nombre} className="animate-aparecer">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2.5 text-[30px] leading-[1.05] font-bold tracking-[-0.03em]">
          <IconoMovimiento id={item.movimientoId} tipo={m?.tipo} className="size-7 shrink-0" />
          <span className="min-w-0">{item.nombre}</span>
        </h2>
        {m && (
          <button
            type="button"
            onClick={() => alTecnica(item.movimientoId)}
            className="mt-1.5 flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-linea px-3 text-[12.5px] font-medium"
          >
            <Info aria-hidden className="size-3.5" strokeWidth={2} />
            Ver técnica
          </button>
        )}
      </div>

      <div className="mt-4 rounded-[20px] bg-tarjeta px-5 py-5">
        <p className="text-[12.5px] text-tinta-suave">Objetivo</p>
        <p className="mt-0.5 flex items-baseline gap-2">
          <span className="text-[56px] leading-none font-bold tracking-[-0.04em] tabular-nums">{principal.valor}</span>
          <span className="text-[19px] font-semibold text-tinta-suave">{principal.unidad}</span>
        </p>
        {principal.extra && <p className="mt-2 text-[14.5px] text-tinta-suave">{principal.extra}</p>}
        {item.notas && <p className="mt-2 text-[13.5px] leading-snug text-tinta-suave">{item.notas}</p>}
        <div className="mt-4 border-t border-linea-fuerte/60 pt-4">
          <Reloj e={e} item={item} ahora={ahora} despachar={despachar} />
        </div>
      </div>

      <fieldset className="mt-4" disabled={e.pausada}>
        <legend className="text-[13px] font-semibold">{hecho ? 'Lo que registraste' : 'Lo que hiciste'}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(item.medida === 'metros' || item.objetivo.metros) && (
            <Campo etiqueta="Metros" valor={valores.metros ?? null} sufijo="m" alCambiar={(v) => cambiar('metros', v)} paso={50} />
          )}
          {(item.medida === 'repeticiones' || item.objetivo.repeticiones) && (
            <Campo etiqueta="Repeticiones" valor={valores.repeticiones ?? null} sufijo="reps" alCambiar={(v) => cambiar('repeticiones', v)} paso={1} />
          )}
          {item.conCarga && <Campo etiqueta="Carga" valor={valores.cargaKg ?? null} sufijo="kg" decimales alCambiar={(v) => cambiar('cargaKg', v)} paso={1} />}
          <CampoTiempo valor={valores.segundos ?? null} alCambiar={(v) => cambiar('segundos', v)} />
          {esCarrera && (
            <label className="col-span-2 flex h-14 items-center gap-3 rounded-[14px] bg-tarjeta px-4">
              <span className="text-[13px] text-tinta-suave">Ritmo</span>
              <input
                type="text"
                value={valores.ritmo ?? ''}
                onChange={(ev) => cambiar('ritmo', ev.currentTarget.value)}
                placeholder={item.objetivo.ritmo ?? (m?.tipo === 'ergometro' ? 'Opcional, por ejemplo 2:00 /500 m' : 'Opcional, por ejemplo 5:00 /km')}
                className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-tinta-tenue"
              />
            </label>
          )}
        </div>
        <p className="mt-2 text-[12.5px] text-tinta-tenue">Si no cargás el tiempo, se guarda el del reloj. Sin GPS ni conexión con las máquinas: los datos los cargás vos.</p>
      </fieldset>

      {hecho ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Boton variante="secundario" disabled={e.pausada} onClick={() => despachar({ tipo: 'item.desmarcar', clave: item.clave })}>
            Dejar pendiente
          </Boton>
          <Boton disabled={e.pausada} onClick={() => despachar({ tipo: 'resultado.editar', clave: item.clave, resultado: valores })}>
            Guardar cambios
          </Boton>
        </div>
      ) : (
        <Boton ancho className="mt-4 h-14 text-[16px]" disabled={e.pausada} onClick={() => despachar({ tipo: 'item.completar', resultado: valores })}>
          <Check aria-hidden strokeWidth={2.5} />
          Completar
        </Boton>
      )}
    </section>
  )
}

function principalDe(item: ItemPaso): { valor: string; unidad: string; extra: string | null } {
  const o = item.objetivo
  const extras = [o.cargaKg && item.conCarga ? `${n(o.cargaKg)} kg` : null, o.ritmo ?? null, item.lado === 'cada_lado' ? 'por lado' : null].filter(Boolean)
  const extra = extras.length ? extras.join(' · ') : null
  if (item.medida === 'metros' && o.metros) return { valor: n(o.metros), unidad: 'metros', extra }
  if (item.medida === 'repeticiones' && o.repeticiones) return { valor: n(o.repeticiones), unidad: 'repeticiones', extra }
  if (o.segundos) return { valor: o.segundos >= 120 && o.segundos % 60 === 0 ? String(o.segundos / 60) : String(o.segundos), unidad: o.segundos >= 120 && o.segundos % 60 === 0 ? 'minutos' : 'segundos', extra }
  return { valor: '—', unidad: '', extra: textoObjetivo(o) || extra }
}

function Campo(props: { etiqueta: string; valor: number | null; sufijo: string; decimales?: boolean; paso: number; alCambiar: (v: number | null) => void }) {
  const { etiqueta, valor, sufijo, decimales = false, paso, alCambiar } = props
  return (
    <div className="flex h-14 items-center gap-1 rounded-[14px] bg-tarjeta pr-1.5 pl-3">
      <span className="flex-1 text-[13px] text-tinta-suave">{etiqueta}</span>
      <button type="button" aria-label={`Restar a ${etiqueta.toLowerCase()}`} onClick={() => alCambiar(Math.max(0, (valor ?? 0) - paso))} className="flex size-8 items-center justify-center rounded-full bg-tarjeta-fuerte">
        <Minus aria-hidden className="size-4" strokeWidth={2} />
      </button>
      <CampoNumero
        etiqueta={etiqueta}
        valor={valor}
        decimales={decimales}
        max={100_000}
        sufijo={sufijo}
        disabled={false}
        alCambiar={alCambiar}
        className="w-[52px] text-[18px] font-semibold"
      />
      <button type="button" aria-label={`Sumar a ${etiqueta.toLowerCase()}`} onClick={() => alCambiar((valor ?? 0) + paso)} className="flex size-8 items-center justify-center rounded-full bg-tarjeta-fuerte">
        <Plus aria-hidden className="size-4" strokeWidth={2} />
      </button>
    </div>
  )
}

/** Tiempo como «m:ss» (o segundos). Vacío = se usa el reloj. */
function CampoTiempo({ valor, alCambiar }: { valor: number | null; alCambiar: (v: number | null) => void }) {
  const [texto, setTexto] = React.useState(valor === null ? '' : reloj(valor * 1000))
  const interpretar = (t: string): number | null => {
    const limpio = t.trim()
    if (!limpio) return null
    const partes = limpio.split(':').map((x) => Number(x))
    if (partes.some((x) => !Number.isFinite(x) || x < 0)) return null
    return partes.reduce((total, x) => total * 60 + x, 0)
  }
  return (
    <label className="flex h-14 items-center gap-2 rounded-[14px] bg-tarjeta px-3">
      <span className="flex-1 text-[13px] text-tinta-suave">Tiempo</span>
      <input
        type="text"
        inputMode="numeric"
        data-campo-grande
        value={texto}
        placeholder="m:ss"
        onChange={(ev) => {
          const t = ev.currentTarget.value
          if (!/^[\d:]*$/.test(t)) return
          setTexto(t)
          alCambiar(interpretar(t))
        }}
        className="w-[72px] bg-transparent text-right text-[18px] font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-tinta-tenue"
      />
    </label>
  )
}

function Descanso({ e, item, ahora, despachar }: PropsItem & { item: ItemDescanso }) {
  const restante = restanteMs(e, ahora) ?? 0
  const motivo = { entre_rondas: 'Entre rondas', entre_series: 'Entre series', tras_paso: 'Pausa', recuperacion: 'Recuperación' }[item.motivo]
  return (
    <section aria-label="Descanso" className="animate-aparecer rounded-[22px] bg-tarjeta px-5 py-7 text-center">
      <p className="text-[14px] font-medium text-tinta-suave">{motivo}</p>
      <p className="mt-1 text-[28px] font-bold tracking-[-0.02em]">Descanso</p>
      <p role="timer" className="mt-4 text-[76px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
        {reloj(restante)}
      </p>
      <div className="mt-6 flex items-center justify-center gap-2">
        <Boton tamano="chico" variante="secundario" className="border-linea-fuerte" disabled={e.pausada} onClick={() => despachar({ tipo: 'descanso.ajustar', segundos: -15 })}>
          −15 s
        </Boton>
        <Boton tamano="chico" variante="secundario" className="border-linea-fuerte" disabled={e.pausada} onClick={() => despachar({ tipo: 'descanso.ajustar', segundos: 15 })}>
          +15 s
        </Boton>
      </div>
      <Boton ancho className="mt-4" disabled={e.pausada} onClick={() => despachar({ tipo: 'descanso.terminar', salteado: true })}>
        Saltar descanso
      </Boton>
    </section>
  )
}

function Amrap({ e, item, ahora, despachar }: PropsItem & { item: ItemAmrap }) {
  const [rondas, setRondas] = React.useState(e.resultados[item.clave]?.rondas ?? 0)
  return (
    <section aria-label="AMRAP" className="animate-aparecer">
      <h2 className="text-[30px] leading-tight font-bold tracking-[-0.03em]">Todas las rondas posibles</h2>
      <div className="mt-4 rounded-[20px] bg-tarjeta px-5 py-5">
        <Reloj e={e} item={item} ahora={ahora} despachar={despachar} grande />
        <ul className="mt-4 space-y-1.5 border-t border-linea-fuerte/60 pt-4">
          {item.pasos.map((p, i) => (
            <li key={i} className="text-[16px]">
              <span className="font-semibold">{p.nombre}</span> · {textoObjetivo(p.objetivo)}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-[16px] bg-tarjeta px-4 py-3">
        <span className="text-[15px] font-medium">Rondas completas</span>
        <span className="flex items-center gap-3">
          <button type="button" aria-label="Restar una ronda" onClick={() => setRondas((r) => Math.max(0, r - 1))} className="flex size-10 items-center justify-center rounded-full bg-tarjeta-fuerte">
            <Minus aria-hidden className="size-4" strokeWidth={2} />
          </button>
          <span className="w-8 text-center text-[24px] font-bold tabular-nums">{rondas}</span>
          <button type="button" aria-label="Sumar una ronda" onClick={() => setRondas((r) => r + 1)} className="flex size-10 items-center justify-center rounded-full bg-accion text-accion-texto">
            <Plus aria-hidden className="size-4" strokeWidth={2} />
          </button>
        </span>
      </div>
      <Boton ancho className="mt-4 h-14" disabled={e.pausada || !!e.resultados[item.clave]} onClick={() => despachar({ tipo: 'item.completar', resultado: { rondas } })}>
        Terminar el bloque
      </Boton>
    </section>
  )
}

/** Lo que sigue después del ítem actual. */
function QueSigue({ e }: { e: EjecucionHibrida }) {
  const siguiente = e.items.slice(e.indiceActual + 1).find((i) => !e.resultados[i.clave])
  if (!siguiente) return null
  const texto =
    siguiente.tipo === 'descanso'
      ? `Descanso · ${duracionCorta(siguiente.segundos)}`
      : siguiente.tipo === 'amrap'
        ? 'AMRAP'
        : [siguiente.nombre, textoObjetivo(siguiente.objetivo, { conSeries: false })].filter(Boolean).join(' · ')
  const detalle = siguiente.tipo !== 'amrap' && siguiente.ronda && siguiente.rondas ? ` (ronda ${siguiente.ronda})` : siguiente.tipo === 'paso' && siguiente.serie ? ` (serie ${siguiente.serie})` : ''
  return (
    <p className="mt-5 flex items-center gap-2 border-t border-linea pt-4 text-[14px] text-tinta-suave">
      <span className="font-medium text-tinta">Sigue:</span>
      <span className="truncate">
        {texto}
        {detalle}
      </span>
    </p>
  )
}

function HojaPasos({ e, alCerrar, alElegir }: { e: EjecucionHibrida; alCerrar: () => void; alElegir: (i: number) => void }) {
  return (
    <Hoja idTitulo="titulo-pasos-hibrido" titulo="Pasos de la sesión" alCerrar={alCerrar}>
      <div className="mt-2 space-y-4 pb-2">
        {e.plan.bloques.map((b, bi) => (
          <section key={b.id}>
            <h3 className="text-[13px] font-semibold text-tinta-suave">
              Bloque {bi + 1} · {b.titulo}
            </h3>
            <ol className="mt-1.5 space-y-1">
              {e.items.map((it, i) => {
                if (it.bloqueIndice !== bi || it.tipo === 'descanso') return null
                const hecho = !!e.resultados[it.clave]
                const actual = i === e.indiceActual
                const nombre = it.tipo === 'amrap' ? 'AMRAP' : it.nombre
                const detalle = it.tipo === 'paso' ? (it.serie ? `Serie ${it.serie}` : it.ronda ? `Ronda ${it.ronda}` : '') : ''
                return (
                  <li key={it.clave}>
                    <button
                      type="button"
                      onClick={() => alElegir(i)}
                      aria-current={actual ? 'step' : undefined}
                      className={cn('flex min-h-11 w-full items-center gap-3 rounded-[12px] px-3 text-left text-[14.5px]', actual ? 'bg-activo-suave' : 'bg-tarjeta')}
                    >
                      <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full', hecho ? 'bg-activo text-activo-texto' : 'border-[1.5px] border-linea-fuerte')}>
                        {hecho && <Check aria-hidden className="size-3" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{nombre}</span>
                      {detalle && <span className="shrink-0 text-[12.5px] text-tinta-suave">{detalle}</span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </Hoja>
  )
}

function BarraAcciones(p: { pausada: boolean; puedeAnterior: boolean; esUltimo: boolean; alAnterior: () => void; alPausa: () => void; alSiguiente: () => void }) {
  return (
    <nav
      aria-label="Acciones del entrenamiento"
      data-ocultar-con-teclado
      className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(to_top,var(--fondo)_72%,transparent)] pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
    >
      <div className="mx-auto flex max-w-[480px] items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={p.alAnterior}
          disabled={!p.puedeAnterior}
          className="flex h-12 items-center justify-center gap-0.5 rounded-full bg-tarjeta pr-3.5 pl-2.5 text-[13.5px] font-medium disabled:opacity-40"
        >
          <ChevronLeft aria-hidden className="size-[18px]" strokeWidth={2} />
          Anterior
        </button>
        <button
          type="button"
          onClick={p.alPausa}
          aria-label={p.pausada ? 'Reanudar entrenamiento' : 'Pausar entrenamiento'}
          aria-pressed={p.pausada}
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accion text-accion-texto"
        >
          {p.pausada ? <Play aria-hidden className="ml-0.5 size-5 fill-current" /> : <Pause aria-hidden className="size-5 fill-current" />}
        </button>
        <button type="button" onClick={p.alSiguiente} className="flex h-12 items-center justify-center gap-0.5 rounded-full bg-tarjeta pr-2.5 pl-3.5 text-[13.5px] font-medium">
          {p.esUltimo ? 'Finalizar' : 'Siguiente'}
          <ChevronRight aria-hidden className="size-[18px]" strokeWidth={2} />
        </button>
      </div>
    </nav>
  )
}
