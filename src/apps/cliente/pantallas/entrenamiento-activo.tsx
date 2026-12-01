import * as React from 'react'
import { ChevronLeft, ChevronRight, Clock, Dumbbell, Ellipsis, Info, List, Pause, Play, RotateCw } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { Hoja } from '@/core/ui/hoja'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import type { AsignacionRutina, DiaEntrenamiento, EjercicioAsignado } from '@/domain/modelos'
import { progreso, sesionDisponible, type AccionSesion, type EjercicioSesion, type SesionActiva } from '@/domain/sesion-activa'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { FichaEjercicio } from '@/features/ejercicios/ficha-ejercicio'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'
import { TarjetaDescanso } from '@/features/sesiones/entrenamiento/descanso'
import { FilaSerie, type EstadoFila } from '@/features/sesiones/entrenamiento/fila-serie'
import { HojaEjercicios } from '@/features/sesiones/entrenamiento/lista-ejercicios-sesion'
import { useSesionActiva } from '@/features/sesiones/usar-sesion-activa'
import { cn } from '@/lib/cn'
import { aFechaISO, esFechaISO, fechaDiaMes, type FechaISO } from '@/lib/fechas'
import { rutaDetalleRutina, rutaResumen } from '../rutas'

/**
 * Entrenamiento activo: una sesión real, guardada en el dispositivo después
 * de cada acción. Llega con la asignación, el día y la fecha de la sesión.
 */
export default function EntrenamientoActivo() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()

  // El aviso flotante se ubica sobre la barra de acciones de esta pantalla.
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

/** Busca la rutina asignada y el día; después abre (o recupera) la sesión. */
function Datos() {
  const { asignacionId = '', diaId = '' } = useParams()
  const [params] = useSearchParams()
  const fechaParam = params.get('fecha')
  const hoy = aFechaISO(new Date())
  const fecha: FechaISO = fechaParam && esFechaISO(fechaParam) ? fechaParam : hoy
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)

  if (cliente.isError || asignaciones.isError) {
    return (
      <div className="pt-6">
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void asignaciones.refetch()
          }}
        />
      </div>
    )
  }
  if (cliente.isPending || asignaciones.isPending) return <Cargando />

  const asignacion = asignaciones.data?.find((a) => a.id === asignacionId)
  const dia = asignacion?.plantilla.dias.find((d) => d.id === diaId)
  if (!cliente.data || !asignacion || !dia) {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="No encontramos esta rutina"
          texto="Puede que ya no esté asignada."
          accion={
            <Link to="/cliente" className="text-[15px] underline underline-offset-4">
              Volver al inicio
            </Link>
          }
        />
      </div>
    )
  }
  // Un día que todavía no llegó no se entrena (el dominio tampoco crea esa sesión).
  if (!sesionDisponible(fecha, hoy)) {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="Todavía no está disponible"
          texto={`Este entrenamiento se habilita el ${fechaDiaMes(fecha)}. Mientras tanto, podés ver la rutina.`}
          accion={
            <Link to={rutaDetalleRutina(asignacion.id, dia.id, fecha)} className="text-[15px] underline underline-offset-4">
              Ver la rutina
            </Link>
          }
        />
      </div>
    )
  }
  return <Sesion clienteId={cliente.data.id} asignacion={asignacion} dia={dia} fecha={fecha} />
}

function Cargando() {
  return (
    <div className="pt-4">
      <EstadoCarga etiqueta="Abriendo el entrenamiento" />
    </div>
  )
}

interface PropsSesion {
  clienteId: string
  asignacion: AsignacionRutina
  dia: DiaEntrenamiento
  fecha: FechaISO
}

type Hojas = null | 'ejercicios' | 'opciones' | 'finalizar' | 'descartar' | { tecnica: EjercicioAsignado }

function Sesion({ clienteId, asignacion, dia, fecha }: PropsSesion) {
  const { estado, despachar, esperarGuardado } = useSesionActiva({ clienteId, asignacion, dia, fecha })
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { avisar } = useAvisos()
  const [hoja, setHoja] = React.useState<Hojas>(null)
  const cerrarHoja = React.useCallback(() => setHoja(null), [])

  const sesion = estado.tipo === 'lista' ? estado.sesion : null
  const actual = sesion?.ejercicioActual ?? 0

  // Al cambiar de ejercicio, se vuelve arriba para ver la demostración.
  const primeraVez = React.useRef(true)
  React.useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [actual])

  // Cuando empieza un descanso, la tarjeta queda a la vista (sin tapar el campo que se está editando).
  const alAparecerDescanso = React.useCallback((el: HTMLDivElement | null) => {
    if (el && !document.activeElement?.matches('input')) el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const terminarDescanso = React.useCallback(() => despachar({ tipo: 'descanso.terminar' }), [despachar])

  if (estado.tipo === 'error') {
    return (
      <div className="pt-6">
        <EstadoError texto={estado.mensaje} alReintentar={() => window.location.reload()} />
      </div>
    )
  }
  if (!sesion) return <Cargando />

  const detalle = rutaDetalleRutina(asignacion.id, dia.id, fecha)
  const volver = () => (ubicacion.key !== 'default' ? navegar(-1) : navegar(detalle))

  if (sesion.estado !== 'en_curso') {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="Este entrenamiento ya está registrado"
          texto="Lo terminaste en esta fecha."
          accion={
            <Link to={rutaResumen(sesion.id)} className="text-[15px] underline underline-offset-4">
              Ver el resumen
            </Link>
          }
        />
      </div>
    )
  }

  const ejercicio = sesion.ejercicios[actual]!
  const total = sesion.ejercicios.length
  const esUltimo = actual === total - 1
  const pendientes = progreso(sesion).total - progreso(sesion).completadas
  const enCurso = sesion.pausada ? null : (ejercicio.series.find((s) => s.estado === 'pendiente')?.numero ?? null)
  const asignado = dia.ejercicios.find((e) => e.id === ejercicio.ejercicioAsignadoId)

  const proxima = (() => {
    const p = sesion.descanso?.proxima
    if (!p) return ''
    const otro = sesion.ejercicios[p.ejercicioIndice]
    return p.ejercicioIndice === actual || !otro ? `Próxima: Serie ${p.serieNumero}` : `Próxima: ${otro.nombre} · Serie ${p.serieNumero}`
  })()

  const finalizar = async () => {
    despachar({ tipo: 'sesion.finalizar' })
    await esperarGuardado()
    navegar(rutaResumen(sesion.id), { replace: true })
  }
  const descartar = async () => {
    despachar({ tipo: 'sesion.descartar' })
    await esperarGuardado()
    avisar('Se descartó el entrenamiento. No quedó registrado.')
    navegar(detalle, { replace: true })
  }
  const pedirFinalizar = () => (pendientes > 0 ? setHoja('finalizar') : void finalizar())

  const accion = (a: AccionSesion) => despachar(a)

  return (
    <>
      <div className="pb-[calc(env(safe-area-inset-bottom)+6rem)]">
        <Encabezado sesion={sesion} alVolver={volver} alOpciones={() => setHoja('opciones')} />

        {sesion.pausada && (
          <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-[12px] bg-tarjeta py-2 text-[13.5px] font-medium">
            <Pause aria-hidden className="size-3.5 fill-current" />
            Entrenamiento en pausa
          </p>
        )}

        <DemostracionEjercicio key={ejercicio.ejercicioAsignadoId} claveFoto={ejercicio.claveFoto} nombre={ejercicio.nombre} />

        <div className="mt-3.5 flex items-center justify-between gap-3">
          <h2 className="min-w-0 text-[22px] leading-tight font-bold tracking-[-0.02em]">{ejercicio.nombre}</h2>
          <button
            type="button"
            disabled={!asignado}
            onClick={() => asignado && setHoja({ tecnica: asignado })}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-linea px-3 text-[12.5px] font-medium"
          >
            <Info aria-hidden className="size-3.5" strokeWidth={2} />
            Ver técnica
          </button>
        </div>
        <Objetivo ejercicio={ejercicio} />

        <ol aria-label={`Series de ${ejercicio.nombre}`} className="mt-3.5 space-y-2">
          {ejercicio.series.map((s) => {
            const estadoFila: EstadoFila = s.estado === 'completada' ? 'completada' : s.numero === enCurso ? 'en_curso' : 'pendiente'
            return (
              <FilaSerie
                key={s.id}
                ejercicio={ejercicio}
                serie={s}
                estado={estadoFila}
                bloqueada={sesion.pausada}
                alCambiar={(campo, valor) => accion({ tipo: 'serie.valor', ejercicio: actual, serie: s.numero, campo, valor })}
                alConfirmar={() => accion({ tipo: 'serie.confirmar', ejercicio: actual, serie: s.numero })}
                alDesmarcar={() => accion({ tipo: 'serie.desmarcar', ejercicio: actual, serie: s.numero })}
              />
            )
          })}
        </ol>

        {sesion.descanso && (
          <div ref={alAparecerDescanso} className="mt-3.5 scroll-mb-[calc(env(safe-area-inset-bottom)+6rem)]">
            <TarjetaDescanso
              sesion={sesion}
              proxima={proxima}
              alAjustar={(segundos) => accion({ tipo: 'descanso.ajustar', segundos })}
              alOmitir={terminarDescanso}
              alTerminar={terminarDescanso}
            />
          </div>
        )}
      </div>

      <BarraAcciones
        pausada={sesion.pausada}
        esUltimo={esUltimo}
        alEjercicios={() => setHoja('ejercicios')}
        alPausa={() => accion({ tipo: 'pausa.alternar' })}
        alSiguiente={() => (esUltimo ? pedirFinalizar() : accion({ tipo: 'ejercicio.ir', indice: actual + 1 }))}
      />

      {hoja === 'ejercicios' && (
        <HojaEjercicios
          ejercicios={sesion.ejercicios}
          actual={actual}
          alCerrar={cerrarHoja}
          alElegir={(indice) => {
            accion({ tipo: 'ejercicio.ir', indice })
            cerrarHoja()
          }}
        />
      )}
      {hoja === 'opciones' && (
        <Hoja idTitulo="titulo-opciones" titulo="Opciones" alCerrar={cerrarHoja}>
          <div className="mt-4 space-y-2">
            <Boton ancho onClick={pedirFinalizar}>
              Finalizar entrenamiento
            </Boton>
            <Boton
              ancho
              variante="secundario"
              className="border-linea-fuerte text-peligro hover:bg-transparent hover:text-peligro"
              onClick={() => setHoja('descartar')}
            >
              Descartar entrenamiento
            </Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'finalizar' && (
        <Hoja idTitulo="titulo-finalizar" titulo="¿Finalizar el entrenamiento?" alCerrar={cerrarHoja}>
          <p className="mt-2 text-[15px] leading-relaxed text-tinta-suave">
            {pendientes === 1 ? 'Queda 1 serie sin registrar.' : `Quedan ${pendientes} series sin registrar.`} Se guarda lo que hiciste; lo
            pendiente queda sin hacer.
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
        <Hoja idTitulo="titulo-descartar" titulo="¿Descartar el entrenamiento?" alCerrar={cerrarHoja}>
          <p className="mt-2 text-[15px] leading-relaxed text-tinta-suave">
            Las series que registraste en esta sesión no se van a guardar.
          </p>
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
      {hoja && typeof hoja === 'object' && <FichaEjercicio ejercicio={hoja.tecnica} alCerrar={cerrarHoja} />}
    </>
  )
}

function Encabezado({ sesion, alVolver, alOpciones }: { sesion: SesionActiva; alVolver: () => void; alOpciones: () => void }) {
  const total = sesion.ejercicios.length
  const { completadas, total: series } = progreso(sesion)
  return (
    <header className="pt-[max(env(safe-area-inset-top),0.75rem)] pb-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={alVolver}
          aria-label="Volver"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tarjeta text-tinta"
        >
          <ChevronLeft aria-hidden className="size-5" strokeWidth={2.25} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="text-[17px] leading-tight font-bold tracking-[-0.01em]">Entrenamiento</h1>
          <p className="truncate text-[12.5px] text-tinta-suave">Rutina: {sesion.rutina}</p>
        </div>
        <button
          type="button"
          onClick={alOpciones}
          aria-label="Opciones del entrenamiento"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tarjeta text-tinta"
        >
          <Ellipsis aria-hidden className="size-5" strokeWidth={2.25} />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Series completadas"
          aria-valuemin={0}
          aria-valuemax={series}
          aria-valuenow={completadas}
          aria-valuetext={`${completadas} de ${series} series`}
          className="flex flex-1 gap-1"
        >
          {sesion.ejercicios.map((e) => {
            const hechas = e.series.filter((s) => s.estado === 'completada').length
            return (
              <span key={e.ejercicioAsignadoId} className="h-[5px] flex-1 overflow-hidden rounded-full bg-tarjeta-fuerte">
                <span
                  className="block h-full rounded-full bg-activo transition-[width] duration-300"
                  style={{ width: `${e.series.length ? (hechas / e.series.length) * 100 : 0}%` }}
                />
              </span>
            )
          })}
        </div>
        <p
          aria-label={`Ejercicio ${sesion.ejercicioActual + 1} de ${total}`}
          className="shrink-0 text-[12.5px] text-tinta-suave tabular-nums"
        >
          {sesion.ejercicioActual + 1} de {total}
        </p>
      </div>
    </header>
  )
}

function Objetivo({ ejercicio: e }: { ejercicio: EjercicioSesion }) {
  const lado = e.porLado ? ' por lado' : ''
  const cantidad =
    e.medida === 'tiempo'
      ? `${e.objetivo.segundos ?? e.objetivo.repeticionesMax} s${lado}`
      : `${e.objetivo.repeticionesMin === e.objetivo.repeticionesMax ? e.objetivo.repeticionesMin : `${e.objetivo.repeticionesMin}–${e.objetivo.repeticionesMax}`} repeticiones${lado}`
  const datos = [
    { icono: Dumbbell, texto: `${e.objetivo.series} ${e.objetivo.series === 1 ? 'serie' : 'series'}`, etiqueta: 'Series' },
    { icono: RotateCw, texto: cantidad, etiqueta: e.medida === 'tiempo' ? 'Duración' : 'Repeticiones' },
    { icono: Clock, texto: e.descansoSegundos > 0 ? `${e.descansoSegundos} seg` : 'Sin descanso', etiqueta: 'Descanso' },
  ]
  return (
    <ul className="mt-1.5 flex items-center text-[12.5px] whitespace-nowrap text-tinta-suave">
      {datos.map(({ icono: Icono, texto, etiqueta }, i) => (
        <li
          key={etiqueta}
          className={cn(
            'flex min-w-0 items-center gap-1.5',
            i > 0 && 'ml-2.5 border-l border-linea-fuerte pl-2.5',
            i === 1 && 'shrink truncate',
          )}
        >
          <Icono aria-hidden className={cn('size-[15px]', etiqueta === 'Series' && 'rotate-45')} strokeWidth={1.8} />
          <span className="sr-only">{etiqueta}: </span>
          {texto}
        </li>
      ))}
    </ul>
  )
}

interface PropsBarra {
  pausada: boolean
  esUltimo: boolean
  alEjercicios: () => void
  alPausa: () => void
  alSiguiente: () => void
}

function BarraAcciones({ pausada, esUltimo, alEjercicios, alPausa, alSiguiente }: PropsBarra) {
  return (
    <nav
      aria-label="Acciones del entrenamiento"
      data-ocultar-con-teclado
      className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(to_top,var(--fondo)_72%,transparent)] pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
    >
      <div className="mx-auto flex max-w-[480px] items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={alEjercicios}
          className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-tarjeta px-3.5 text-[13.5px] font-medium"
        >
          <List aria-hidden className="size-[18px]" strokeWidth={2} />
          Ejercicios
        </button>
        <button
          type="button"
          onClick={alPausa}
          aria-label={pausada ? 'Reanudar entrenamiento' : 'Pausar entrenamiento'}
          aria-pressed={pausada}
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accion text-accion-texto"
        >
          {pausada ? <Play aria-hidden className="ml-0.5 size-5 fill-current" /> : <Pause aria-hidden className="size-5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={alSiguiente}
          className="flex h-12 items-center justify-center gap-0.5 rounded-full bg-tarjeta pr-2.5 pl-3.5 text-[13.5px] font-medium whitespace-nowrap"
        >
          {esUltimo ? 'Finalizar' : 'Siguiente ejercicio'}
          <ChevronRight aria-hidden className="size-[18px]" strokeWidth={2} />
        </button>
      </div>
    </nav>
  )
}
