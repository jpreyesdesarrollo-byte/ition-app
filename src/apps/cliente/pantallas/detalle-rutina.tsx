import * as React from 'react'
import { EsqueletoDetalle } from '@/core/tacto/esqueletos'
import { CalendarClock, Check, Play } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { TEXTO_NO_DISPONIBLE, useAvisos } from '@/core/notifications/avisos'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import type { EjercicioAsignado } from '@/domain/modelos'
import { estadoDeSesion, type EstadoSesionDelDia } from '@/domain/semana'
import { sesionDisponible } from '@/domain/sesion-activa'
import { QueTrabaja, useSigueEnTuRutina } from '@/features/biblioteca/suelto-del-club'
import { useAsignacionesParaEntrenar } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { FichaEjercicio } from '@/features/ejercicios/ficha-ejercicio'
import { ListaEjercicios } from '@/features/ejercicios/lista-ejercicios'
import { FondoFoto, VIDRIO } from '@/features/imagenes/fondo-foto'
import { EncabezadoRutina } from '@/features/rutinas/encabezado-rutina'
import { etiquetaAccionSesion } from '@/features/sesiones/accion-sesion'
import { tipoDeEntrenamiento } from '@/features/sesiones/entrenamiento-del-dia'
import { useSesionCompletadaDel } from '@/features/sesiones/usar-sesion-terminada'
import { useFechasCompletadas, useFechasEnCurso } from '@/features/sesiones/usar-sesiones'
import { aFechaISO, cuandoEs, desdeFechaISO, esFechaISO, fechaDiaMes, nombreDia, type FechaISO } from '@/lib/fechas'
import { cn } from '@/lib/cn'
import { useBarraDeEstado } from '@/lib/use-nativo'
import { rutaDetalleRutina, rutaEjercicio, rutaEntrenamientoActivo, rutaResumen } from '../rutas'

/**
 * Detalle de un día de entrenamiento de una rutina asignada.
 * Llega con la asignación y el día en la dirección y, si viene de una fecha
 * (por ejemplo, desde el Inicio), con `?fecha=` para mostrar el estado de esa
 * sesión. Sin fecha, es la rutina como plantilla.
 */
export default function DetalleRutina() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()

  // El aviso flotante se ubica sobre el botón fijo de esta pantalla.
  React.useEffect(() => {
    window.scrollTo(0, 0)
    const raiz = document.documentElement
    const anterior = raiz.style.getPropertyValue('--alto-nav')
    raiz.style.setProperty('--alto-nav', '5.5rem')
    return () => raiz.style.setProperty('--alto-nav', anterior)
  }, [])

  return (
    <div className="min-h-dvh bg-fondo">
      <div className="relative mx-auto max-w-[480px] px-5">
        {!enLinea && <AvisoSinConexion />}
        <LimiteErrores clave={pathname}>
          <Contenido />
        </LimiteErrores>
      </div>
    </div>
  )
}

function Contenido() {
  const { asignacionId = '', diaId = '' } = useParams()
  const [params] = useSearchParams()
  const fechaParam = params.get('fecha')
  const fecha: FechaISO | null = fechaParam && esFechaISO(fechaParam) ? fechaParam : null

  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { sesion } = useSesion()
  const { avisar } = useAvisos()
  const [ejercicio, setEjercicio] = React.useState<EjercicioAsignado | null>(null)
  const cerrarFicha = React.useCallback(() => setEjercicio(null), [])

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const clienteId = cliente.data?.id
  const asignaciones = useAsignacionesParaEntrenar(clienteId, asignacionId)
  // El estado es de la sesión de esa fecha; sin fecha no se consulta nada.
  const completadas = useFechasCompletadas(fecha ? clienteId : undefined, fecha ?? '', fecha ?? '')
  const enCurso = useFechasEnCurso(fecha ? clienteId : undefined, fecha ?? '', fecha ?? '')
  const sigue = useSigueEnTuRutina(asignacionId.startsWith('suelto:') ? clienteId : undefined)
  const terminada = useSesionCompletadaDel(fecha ? clienteId : undefined, asignacionId, diaId, fecha)

  const volver = () => (ubicacion.key !== 'default' ? navegar(-1) : navegar('/cliente'))

  if (cliente.isError || asignaciones.isError || completadas.isError || enCurso.isError) {
    return (
      <div className="pt-6">
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void asignaciones.refetch()
            void completadas.refetch()
            void enCurso.refetch()
          }}
        />
      </div>
    )
  }
  if (cliente.isPending || asignaciones.isPending || (fecha && (completadas.isPending || enCurso.isPending))) {
    return (
      <div className="pt-4">
        <EstadoCarga etiqueta="Cargando la rutina">
          <EsqueletoDetalle />
        </EstadoCarga>
      </div>
    )
  }

  const asignacion = asignaciones.data?.find((a) => a.id === asignacionId)
  const dia = asignacion?.plantilla.dias.find((d) => d.id === diaId)
  if (!asignacion || !dia) {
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

  const hoyISO = aFechaISO(new Date())
  // Un plan propio o un suelto se mira por su propia sesión: otro entrenamiento
  // del mismo día no lo da por hecho.
  const propio = asignacion.origen === 'socio' || asignacion.origen === 'suelto'
  const estado: EstadoSesionDelDia = !fecha
    ? 'programado'
    : propio
      ? terminada
        ? 'completado'
        : 'programado'
      : estadoDeSesion(fecha, hoyISO, completadas.data ?? new Set(), enCurso.data ?? new Set())
  const delClub = asignacion.origen === 'suelto'
  const accion = delClub && estado === 'programado' ? 'Hacer esta hoy' : (etiquetaAccionSesion(estado) ?? 'Comenzar entrenamiento')
  // Una rutina de un día que todavía no llegó se consulta, pero no se empieza.
  const disponible = sesionDisponible(fecha ?? hoyISO, hoyISO)

  // Comenzar o continuar abre la sesión de esa fecha (sin fecha: la de hoy);
  // si ya se hizo, su resumen. Registrar un día pasado llega en otra etapa.
  const dias = asignacion.plantilla.dias
  const conPestanas = !delClub && dias.length > 1
  const posicion = dias.findIndex((d) => d.id === dia.id) + 1
  const antetitulo = delClub ? 'Del club' : dias.length > 1 ? `Día ${posicion} de ${dias.length}` : asignacion.plantilla.nombre
  const cantidad = cantidadEjercicios(dia)
  const series = dia.ejercicios.reduce((t, e) => t + (e.series || 0), 0)

  const alAccion = () => {
    if (estado === 'programado' || estado === 'en_curso') navegar(rutaEntrenamientoActivo(asignacion.id, dia.id, fecha ?? hoyISO))
    else if (estado === 'completado' && terminada) navegar(rutaResumen(terminada.id))
    else avisar(TEXTO_NO_DISPONIBLE)
  }

  return (
    <>
      <BarraClara />
      <FondoFoto categoria={dia.categoria} fotoPropia={asignacion.plantilla.foto} />
      <div className="relative pb-[calc(env(safe-area-inset-bottom)+6.5rem)] text-white">
        <EncabezadoRutina
          nombre={dia.nombre}
          antetitulo={antetitulo}
          subtitulo={[tipoDeEntrenamiento(dia) || (delClub ? '' : asignacion.plantilla.nombre), fecha ? cuandoEs(fecha, hoyISO) : null]
            .filter(Boolean)
            .join(' · ')}
          cifras={[
            [String(estimarDuracionMinutos(dia)), 'min'],
            [String(cantidad), cantidad === 1 ? 'ejercicio' : 'ejercicios'],
            [String(series), series === 1 ? 'serie' : 'series'],
          ]}
          estado={<EstadoSesion estado={estado} conFecha={!!fecha} />}
          alVolver={volver}
        />

        <div>
          {conPestanas && (
            <nav aria-label="Días de la rutina" className="-mx-5 mt-5 overflow-x-auto px-5 [scrollbar-width:none]">
              <ul className={cn('gap-2', dias.length <= 3 ? 'grid grid-cols-3' : 'flex')}>
                {dias.map((d, i) => (
                  <li key={d.id} className={cn('min-w-0', dias.length > 3 && 'w-[31%] shrink-0')}>
                    <Link
                      to={rutaDetalleRutina(asignacion.id, d.id, fecha ?? undefined)}
                      replace
                      data-tacto="seleccion"
                      aria-current={d.id === dia.id ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 flex-col justify-center rounded-[14px] px-2.5 py-1.5',
                        d.id === dia.id ? 'bg-white text-marca' : VIDRIO,
                      )}
                    >
                      <span className={cn('text-[11px]', d.id === dia.id ? 'text-marca' : 'text-white/75')}>Día {i + 1}</span>
                      <span className={cn('truncate text-[13.5px]', d.id === dia.id ? 'font-semibold' : 'text-white')}>{d.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {delClub && <QueTrabaja asignacion={asignacion} clara />}
          {delClub && (
            <p className="mt-2 text-[14px] text-white/80">
              {sigue ? `Queda registrada. Tu rutina sigue: la próxima vez te toca ${sigue}.` : 'Queda registrada en tu progreso.'}
            </p>
          )}

          <div className="mt-6 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[20px] font-normal">Ejercicios</h2>
            <span className="truncate text-[12.5px] text-white/70">Tocá uno para ver cómo se hace</span>
          </div>
          <div className="mt-2.5">
            <ListaEjercicios ejercicios={dia.ejercicios} alElegir={setEjercicio} vidrio />
          </div>
        </div>
      </div>

      <div
        data-ocultar-con-teclado
        className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-b from-[#05242d]/0 to-[#05242d] to-40% pt-8 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
      >
        <div className="mx-auto max-w-[480px] px-5">
          {disponible ? (
            <button
              type="button"
              onClick={alAccion}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white text-[16px] font-semibold text-marca transition-transform active:scale-[.98]"
            >
              {estado === 'programado' && <Play aria-hidden className="size-4 fill-current" />}
              {accion}
            </button>
          ) : (
            <button type="button" disabled className="flex h-11 w-full items-center justify-center gap-2 text-[15px] text-white/75">
              <CalendarClock aria-hidden className="size-5" strokeWidth={1.75} />
              {textoDisponibleEl(fecha ?? hoyISO)}
            </button>
          )}
        </div>
      </div>

      {ejercicio && (
        <FichaEjercicio
          ejercicios={ordenDelDia(dia.ejercicios)}
          inicial={Math.max(
            0,
            ordenDelDia(dia.ejercicios).findIndex((x) => x.id === ejercicio.id),
          )}
          alCerrar={cerrarFicha}
          aFicha={rutaEjercicio}
          titulo={dia.nombre}
        />
      )}
    </>
  )
}

/** «Disponible el lunes 23 de noviembre». */
function textoDisponibleEl(fecha: FechaISO): string {
  return `Disponible el ${nombreDia(desdeFechaISO(fecha), 'long')} ${fechaDiaMes(fecha)}`
}

/** Estado de la sesión de esa fecha. La rutina sola (sin fecha) no tiene estado. */
const ordenDelDia = (ejercicios: EjercicioAsignado[]) => [...ejercicios].sort((a, b) => a.orden - b.orden)

function EstadoSesion({ estado, conFecha }: { estado: EstadoSesionDelDia; conFecha: boolean }) {
  if (!conFecha) return null
  const texto =
    estado === 'completado' ? 'Completado' : estado === 'en_curso' ? 'En curso' : estado === 'no_realizado' ? 'Sin registro' : 'Pendiente'
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-white/90">
      <span aria-hidden>·</span>
      {estado === 'completado' && <Check aria-hidden className="size-3.5" strokeWidth={2.5} />}
      {texto}
    </span>
  )
}

/** Sobre la foto: la hora y la batería en blanco. */
function BarraClara() {
  useBarraDeEstado('clara')
  return null
}
