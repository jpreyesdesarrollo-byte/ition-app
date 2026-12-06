import * as React from 'react'
import { CalendarClock, Check, Play } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { TEXTO_NO_DISPONIBLE, useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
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
import { EncabezadoRutina } from '@/features/rutinas/encabezado-rutina'
import { etiquetaAccionSesion } from '@/features/sesiones/accion-sesion'
import { tipoDeEntrenamiento } from '@/features/sesiones/entrenamiento-del-dia'
import { useSesionCompletadaDel } from '@/features/sesiones/usar-sesion-terminada'
import { useFechasCompletadas, useFechasEnCurso } from '@/features/sesiones/usar-sesiones'
import { aFechaISO, cuandoEs, desdeFechaISO, esFechaISO, fechaDiaMes, nombreDia, type FechaISO } from '@/lib/fechas'
import { cn } from '@/lib/cn'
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
    <div className="min-h-dvh bg-tarjeta">
      <div className="mx-auto max-w-[480px] px-4">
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
        <EstadoCarga etiqueta="Cargando la rutina" />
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
      <div className="pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
        <EncabezadoRutina
          nombre={dia.nombre}
          antetitulo={antetitulo}
          datos={[`${estimarDuracionMinutos(dia)} min`, `${cantidad} ${cantidad === 1 ? 'ejercicio' : 'ejercicios'}`, `${series} ${series === 1 ? 'serie' : 'series'}`].join(' · ')}
          categoria={dia.categoria}
          fotoPropia={asignacion.plantilla.foto}
          contexto={[tipoDeEntrenamiento(dia) || asignacion.plantilla.nombre, fecha ? cuandoEs(fecha, hoyISO) : null].filter(Boolean).join(' · ')}
          estado={<EstadoSesion estado={estado} conFecha={!!fecha} />}
          alVolver={volver}
        />

        <div>
          {conPestanas && (
            <nav aria-label="Días de la rutina" className="-mx-4 mt-2 overflow-x-auto px-4 [scrollbar-width:none]">
              <ul className={cn('gap-2', dias.length <= 3 ? 'grid grid-cols-3' : 'flex')}>
                {dias.map((d, i) => (
                  <li key={d.id} className={cn('min-w-0', dias.length > 3 && 'w-[31%] shrink-0')}>
                    <Link
                      to={rutaDetalleRutina(asignacion.id, d.id, fecha ?? undefined)}
                      replace
                      aria-current={d.id === dia.id ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 flex-col justify-center rounded-[12px] bg-tarjeta px-2.5 py-1.5',
                        d.id === dia.id ? 'border-[1.5px] border-marca-elegido' : 'border border-linea',
                      )}
                    >
                      <span className={cn('text-[11px]', d.id === dia.id ? 'text-marca-elegido' : 'text-tinta-suave')}>Día {i + 1}</span>
                      <span className={cn('truncate text-[13.5px]', d.id === dia.id ? 'font-semibold text-tinta' : 'text-tinta')}>{d.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {delClub && <QueTrabaja asignacion={asignacion} />}
          {delClub && (
            <p className="mt-3 mb-4 text-[14px] text-tinta-suave">
              {sigue ? `Queda registrada. Tu rutina sigue: la próxima vez te toca ${sigue}.` : 'Queda registrada en tu progreso.'}
            </p>
          )}

          <div className="mt-4 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[20px] font-normal">Ejercicios</h2>
            <span className="truncate text-[12.5px] text-tinta-suave">Tocá uno para ver cómo se hace</span>
          </div>
          <div className="mt-2 rounded-[20px] border border-linea bg-tarjeta px-3.5">
            <ListaEjercicios ejercicios={dia.ejercicios} alElegir={setEjercicio} />
          </div>
        </div>
      </div>

      <div
        data-ocultar-con-teclado
        className="fixed inset-x-0 bottom-0 z-40 bg-fondo pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] before:pointer-events-none before:absolute before:inset-x-0 before:-top-10 before:h-10 before:bg-gradient-to-b before:from-fondo/0 before:to-fondo"
      >
        <div className="mx-auto max-w-[480px] px-4">
          {disponible ? (
            <Boton ancho onClick={alAccion}>
              {estado === 'programado' && <Play aria-hidden className="size-4 fill-current" />}
              {accion}
            </Boton>
          ) : (
            <Boton ancho disabled variante="texto" className="h-11 text-[15px] text-tinta-suave disabled:opacity-100">
              <CalendarClock aria-hidden strokeWidth={1.75} />
              {textoDisponibleEl(fecha ?? hoyISO)}
            </Boton>
          )}
        </div>
      </div>

      {ejercicio && (
        <FichaEjercicio
          ejercicios={ordenDelDia(dia.ejercicios)}
          inicial={Math.max(0, ordenDelDia(dia.ejercicios).findIndex((x) => x.id === ejercicio.id))}
          alCerrar={cerrarFicha}
          aFicha={rutaEjercicio}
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
function EstadoSesion({ estado, conFecha }: { estado: EstadoSesionDelDia; conFecha: boolean }) {
  if (!conFecha) return null
  if (estado === 'completado') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-hecho">
        <Check aria-hidden className="size-3.5" strokeWidth={2.5} /> Completado
      </span>
    )
  }
  if (estado === 'en_curso') return <span className="shrink-0 text-tinta">En curso</span>
  if (estado === 'no_realizado') return <span className="shrink-0">Sin registro</span>
  return <span className="shrink-0">Pendiente</span>
}

const ordenDelDia = (ejercicios: EjercicioAsignado[]) => [...ejercicios].sort((a, b) => a.orden - b.orden)
