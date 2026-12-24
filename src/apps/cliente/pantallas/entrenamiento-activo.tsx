import * as React from 'react'
import { useSinGestoVolver } from '@/core/tacto/gesto-volver'
import { ChevronLeft, Clock, Ellipsis, List, Pause, Play } from 'lucide-react'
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
import { useAsignacionesParaEntrenar } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { FichaEjercicio } from '@/features/ejercicios/ficha-ejercicio'
import { TarjetaVideo } from '@/features/sesiones/entrenamiento/tarjeta-video'
import { FondoFoto, VIDRIO } from '@/features/imagenes/fondo-foto'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'
import { TarjetaDescanso } from '@/features/sesiones/entrenamiento/descanso'
import { vibrar } from '@/lib/nativo'
import { useAvisoDescanso, useBarraDeEstado, usePantallaPrendida } from '@/lib/use-nativo'
import { type EstadoFila } from '@/features/sesiones/entrenamiento/fila-serie'
import { SerieAbierta, SerieCerrada } from '@/features/sesiones/entrenamiento/serie-abierta'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { vezPasada } from '@/domain/resumen-progreso'
import { HojaEjercicios } from '@/features/sesiones/entrenamiento/lista-ejercicios-sesion'
import { useSesionActiva } from '@/features/sesiones/usar-sesion-activa'
import { aFechaISO, esFechaISO, fechaDiaMes, type FechaISO } from '@/lib/fechas'
import { rutaDetalleRutina, rutaResumen } from '../rutas'

/**
 * Entrenamiento activo: una sesión real, guardada en el dispositivo después
 * de cada acción. Llega con la asignación, el día y la fecha de la sesión.
 */
export default function EntrenamientoActivo() {
  // Mientras entrena, volver deslizando no lo saca de la sesión sin querer.
  useSinGestoVolver()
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
    <div className="min-h-dvh bg-[#05242d]">
      <div className="relative mx-auto max-w-[480px] px-4">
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
  const asignaciones = useAsignacionesParaEntrenar(cliente.data?.id, asignacionId)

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
  // La serie abierta a mano (para corregir o adelantar); null: la de ahora.
  const [abiertaEn, setAbiertaEn] = React.useState<{ ejercicio: number; serie: number } | null>(null)
  const historial = useHistorial(clienteId)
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

  // En el iPhone: la pantalla no se apaga mientras entrena, y si bloquea el celular el fin del descanso avisa.
  usePantallaPrendida(sesion?.estado === 'en_curso')
  useBarraDeEstado('clara')
  const siguiente = sesion?.descanso?.proxima
  const textoAviso = siguiente
    ? `Va la serie ${siguiente.serieNumero}${siguiente.ejercicioIndice !== actual ? ` de ${sesion?.ejercicios[siguiente.ejercicioIndice]?.nombre ?? 'el próximo ejercicio'}` : ''}.`
    : 'Seguí con la próxima serie.'
  useAvisoDescanso({ terminaEn: sesion?.descanso?.terminaEn ?? null, pausado: sesion?.pausada ?? false, texto: textoAviso })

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
  // Lo de la vez pasada sale del historial ya terminado (nunca de esta sesión).
  const anterior = vezPasada((historial.data ?? []).filter((x) => x.id !== sesion.id), ejercicio.ejercicioId)

  const proxima = (() => {
    const p = sesion.descanso?.proxima
    if (!p) return ''
    const otro = sesion.ejercicios[p.ejercicioIndice]
    return p.ejercicioIndice === actual || !otro ? `Próxima: Serie ${p.serieNumero}` : `Próxima: ${otro.nombre} · Serie ${p.serieNumero}`
  })()

  const finalizar = async () => {
    void vibrar('exito')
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

  // Abierta a mano solo vale en el ejercicio donde se abrió.
  const abierta = abiertaEn?.ejercicio === actual ? abiertaEn.serie : null
  const setAbierta = (n: number | null) => setAbiertaEn(n === null ? null : { ejercicio: actual, serie: n })
  const abiertaNum = abierta ?? enCurso ?? ejercicio.series.find((x) => x.estado === 'pendiente')?.numero ?? null
  const serieAbierta = ejercicio.series.find((x) => x.numero === abiertaNum) ?? null
  const confirmar = (n: number) => {
    void vibrar('suave')
    accion({ tipo: 'serie.confirmar', ejercicio: actual, serie: n })
    setAbierta(null)
  }
  const principal: { texto: string; alTocar: () => void; deshabilitado: boolean } =
    serieAbierta && serieAbierta.estado !== 'completada'
      ? { texto: `Hice la serie ${serieAbierta.numero}`, alTocar: () => confirmar(serieAbierta.numero), deshabilitado: sesion.pausada }
      : serieAbierta && abierta !== null
        ? { texto: 'Listo', alTocar: () => setAbierta(null), deshabilitado: false }
        : {
            texto: esUltimo ? 'Finalizar' : 'Siguiente ejercicio',
            alTocar: () => (esUltimo ? pedirFinalizar() : accion({ tipo: 'ejercicio.ir', indice: actual + 1 })),
            deshabilitado: false,
          }
  const quedanEnEste = ejercicio.series.some((x) => x.estado === 'pendiente')

  return (
    <>
      <FondoDelEjercicio claveFoto={ejercicio.claveFoto} />
      <div className="relative pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+6rem)] text-white">
        <Barra sesion={sesion} alVolver={volver} alPausa={() => accion({ tipo: 'pausa.alternar' })} alOpciones={() => setHoja('opciones')} />
        <div className="mt-5">
          <p aria-label={`Ejercicio ${actual + 1} de ${total}`} className="text-[13px] text-white/80">
            {sesion.rutina} · ejercicio {actual + 1} de {total}
          </p>
          <h1 className="mt-0.5 font-display text-[30px] leading-[1.05] font-light tracking-[-0.01em]">{ejercicio.nombre}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13.5px] text-white/80">
            <Objetivo ejercicio={ejercicio} />
            <span aria-hidden>·</span>
            <button type="button" disabled={!asignado} onClick={() => asignado && setHoja({ tecnica: asignado })} className="underline underline-offset-4">
              Técnica
            </button>
          </div>
        </div>
        <div className="mt-3.5">
          <TarjetaVideo key={ejercicio.ejercicioAsignadoId} claveFoto={ejercicio.claveFoto} nombre={ejercicio.nombre} />
        </div>

        <div className="mt-2">
          {sesion.pausada && (
            <p role="status" className={cn('mt-2 flex items-center justify-center gap-2 rounded-[14px] py-2 text-[13.5px] font-medium', VIDRIO)}>
              <Pause aria-hidden className="size-3.5 fill-current" />
              Entrenamiento en pausa
            </p>
          )}

          <ol aria-label={`Series de ${ejercicio.nombre}`}>
            {ejercicio.series.map((s) => {
              const estadoFila: EstadoFila = s.estado === 'completada' ? 'completada' : s.numero === enCurso ? 'en_curso' : 'pendiente'
              const comunes = {
                vidrio: true,
                ejercicio,
                serie: s,
                estado: estadoFila,
                bloqueada: sesion.pausada,
                alConfirmar: () => confirmar(s.numero),
                alDesmarcar: () => accion({ tipo: 'serie.desmarcar', ejercicio: actual, serie: s.numero }),
              }
              return s.numero === abiertaNum ? (
                <SerieAbierta
                  key={s.id}
                  {...comunes}
                  vezPasada={anterior?.[s.numero - 1] ?? undefined}
                  alCambiar={(campo, valor) => accion({ tipo: 'serie.valor', ejercicio: actual, serie: s.numero, campo, valor })}
                />
              ) : (
                <SerieCerrada key={s.id} {...comunes} alAbrir={() => setAbierta(s.numero)} />
              )
            })}
          </ol>

          {sesion.descanso ? (
            <div ref={alAparecerDescanso} className="mt-3.5 scroll-mb-[calc(env(safe-area-inset-bottom)+6rem)]">
              <TarjetaDescanso
                sesion={sesion}
                proxima={proxima}
                alAjustar={(segundos) => accion({ tipo: 'descanso.ajustar', segundos })}
                alOmitir={terminarDescanso}
                alTerminar={terminarDescanso}
              />
            </div>
          ) : (
            quedanEnEste &&
            ejercicio.descansoSegundos > 0 && (
              <p className="mt-2 flex h-11 items-center justify-center gap-2 text-[14px] text-white/85">
                <Clock aria-hidden className="size-4" strokeWidth={1.9} />
                Después, <b className="font-semibold">{ejercicio.descansoSegundos} s</b> de descanso
              </p>
            )
          )}
          {quedanEnEste && !esUltimo && (
            <button
              type="button"
              onClick={() => accion({ tipo: 'ejercicio.ir', indice: actual + 1 })}
              className="mt-1 h-11 text-[14px] text-white/75 underline underline-offset-4"
            >
              Pasar al siguiente ejercicio
            </button>
          )}

        </div>
      </div>

      <BarraAcciones alEjercicios={() => setHoja('ejercicios')} principal={principal} />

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
      {hoja && typeof hoja === 'object' && (
        <FichaEjercicio
          ejercicios={sesion.ejercicios.map((x) => dia.ejercicios.find((d) => d.id === x.ejercicioAsignadoId)).filter((d): d is EjercicioAsignado => !!d)}
          inicial={actual}
          hechos={new Set(sesion.ejercicios.filter((x) => x.series.every((s) => s.estado !== 'pendiente')).map((x) => x.ejercicioAsignadoId))}
          alCerrar={cerrarHoja}
        />
      )}
    </>
  )
}

function Barra({ sesion, alVolver, alPausa, alOpciones }: { sesion: SesionActiva; alVolver: () => void; alPausa: () => void; alOpciones: () => void }) {
  const { completadas, total: series } = progreso(sesion)
  const redondo = cn('flex size-11 shrink-0 items-center justify-center rounded-full text-white', VIDRIO)
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={alVolver} aria-label="Volver" className={redondo}>
        <ChevronLeft aria-hidden className="size-5" strokeWidth={2} />
      </button>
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
            <span key={e.ejercicioAsignadoId} className="h-[4px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${e.series.length ? (hechas / e.series.length) * 100 : 0}%` }} />
            </span>
          )
        })}
      </div>
      <button
        type="button"
        onClick={alPausa}
        aria-label={sesion.pausada ? 'Reanudar entrenamiento' : 'Pausar entrenamiento'}
        aria-pressed={sesion.pausada}
        className={redondo}
      >
        {sesion.pausada ? <Play aria-hidden className="ml-0.5 size-4 fill-current" /> : <Pause aria-hidden className="size-4 fill-current" />}
      </button>
      <button type="button" onClick={alOpciones} aria-label="Opciones del entrenamiento" className={redondo}>
        <Ellipsis aria-hidden className="size-5" strokeWidth={2} />
      </button>
    </div>
  )
}

/** De fondo, la foto del ejercicio desenfocada con el velo de la marca (lienzo E1). */
function FondoDelEjercicio({ claveFoto }: { claveFoto: string | null | undefined }) {
  const foto = useFotoDeEjercicio(claveFoto ?? null)
  return <FondoFoto src={foto?.tamanos[0]?.src ?? foto?.src ?? null} encuadre={foto?.encuadre} categoria="fuerza-cuerpo-completo" />
}

/** «4 series · 8–12 repeticiones · 90 s de descanso». */
function Objetivo({ ejercicio: e }: { ejercicio: EjercicioSesion }) {
  const lado = e.porLado ? ' por lado' : ''
  const cantidad =
    e.medida === 'tiempo'
      ? `${e.objetivo.segundos ?? e.objetivo.repeticionesMax} s${lado}`
      : `${e.objetivo.repeticionesMin === e.objetivo.repeticionesMax ? e.objetivo.repeticionesMin : `${e.objetivo.repeticionesMin}–${e.objetivo.repeticionesMax}`} repeticiones${lado}`
  const partes = [`${e.objetivo.series} ${e.objetivo.series === 1 ? 'serie' : 'series'}`, cantidad, e.descansoSegundos > 0 ? `${e.descansoSegundos} s de descanso` : 'Sin descanso']
  return (
    <>
      {partes.map((t, i) => (
        <React.Fragment key={t}>
          {i > 0 && <span aria-hidden>·</span>}
          <span>{t}</span>
        </React.Fragment>
      ))}
    </>
  )
}

function BarraAcciones({ alEjercicios, principal }: { alEjercicios: () => void; principal: { texto: string; alTocar: () => void; deshabilitado: boolean } }) {
  return (
    <nav
      aria-label="Acciones del entrenamiento"
      data-ocultar-con-teclado
      className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-b from-[#05242d]/0 to-[#05242d] to-40% pt-8 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
    >
      <div className="mx-auto flex max-w-[480px] items-center gap-2.5 px-4">
        <button
          type="button"
          onClick={alEjercicios}
          aria-label="Ejercicios"
          className={cn('flex size-12 shrink-0 items-center justify-center rounded-full text-white', VIDRIO)}
        >
          <List aria-hidden className="size-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={principal.alTocar}
          disabled={principal.deshabilitado}
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-tarjeta text-[16px] font-semibold text-marca disabled:opacity-50"
        >
          {principal.texto}
        </button>
      </div>
    </nav>
  )
}
