import * as React from 'react'
import { CalendarDays, ChartNoAxesColumnIncreasing } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError } from '@/core/ui/estados'
import { Hoja } from '@/core/ui/hoja'
import {
  agendaDeEntrenamientos,
  entrenamientoDestacado,
  proximosEntrenamientos,
  situacionDeEntrenamientos,
  type EntrenamientoAgendado,
  type SituacionEntrenamientos,
} from '@/domain/agenda'
import type { AsignacionRutina } from '@/domain/modelos'
import { estadoDelPrograma, programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { Acceso, FilaPrograma, FilaProximo, SinDestacado, TarjetaDestacada } from '@/features/entrenamientos/componentes'
import { SeccionSesionesHibridas } from '@/features/hibrido/lista-alumno'
import { ETIQUETA_ESTADO_PROGRAMA } from '@/features/programa/componentes'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO } from '@/lib/fechas'
import { rutaDetalleRutina, rutaEntrenamientoActivo, rutaHistorial, rutaPrograma, rutaResumen, rutaSesionHibrida } from '../rutas'

const SIN_DESTACADO: Record<Exclude<SituacionEntrenamientos, 'con_entrenamientos'>, { titulo: string; texto: string }> = {
  sin_programa: {
    titulo: 'Todavía no tenés un programa',
    texto: 'Cuando tu entrenador te asigne una rutina, vas a ver acá tus próximos entrenamientos.',
  },
  pausado: {
    titulo: 'Tu programa está pausado',
    texto: 'Cuando tu entrenador lo retome, vas a ver acá tus próximos entrenamientos.',
  },
  finalizado: {
    titulo: 'Tu programa terminó',
    texto: 'Cuando tu entrenador te asigne uno nuevo, lo vas a ver acá.',
  },
  sin_proximos: {
    titulo: 'Sin entrenamientos por ahora',
    texto: 'No tenés entrenamientos programados en los próximos días.',
  },
}

/**
 * Entrenamientos del alumno: el entrenamiento que toca (en curso, de hoy o
 * el próximo), los accesos a Mi programa y a Historial, y lo que viene en la
 * semana. Todo sale de la agenda del dominio; las reglas de fechas futuras y
 * de vigencia son las mismas que en el resto de la app.
 */
export default function Entrenamientos() {
  const { sesion } = useSesion()
  const navegar = useNavigate()
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)
  const [eligiendo, setEligiendo] = React.useState(false)
  const cerrarHoja = React.useCallback(() => setEligiendo(false), [])

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const sesiones = useSesionesDelAlumno(cliente.data?.id)

  const datos = React.useMemo(() => {
    if (!asignaciones.data || !sesiones.data) return null
    const agenda = agendaDeEntrenamientos(asignaciones.data, sesiones.data, hoy)
    const destacado = entrenamientoDestacado(agenda, asignaciones.data, sesiones.data, hoy)
    const proximos = proximosEntrenamientos(agenda, destacado, hoy)
    const programas = new Set([...(destacado ? [destacado] : []), ...proximos].map((e) => e.asignacion.id))
    return {
      destacado,
      proximos,
      situacion: situacionDeEntrenamientos(asignaciones.data, destacado, hoy),
      // El programa se nombra solo si en pantalla hay entrenamientos de más de uno.
      conPrograma: programas.size > 1,
    }
  }, [asignaciones.data, sesiones.data, hoy])

  // Mi programa: los programas que no terminaron; si todos terminaron, se pueden ver igual.
  const programas = React.useMemo(() => {
    const todas = asignaciones.data ?? []
    const enCurso = programasEnCurso(todas, hoyISO)
    return enCurso.length > 0 ? enCurso : todas
  }, [asignaciones.data, hoyISO])

  const abrirProgramas =
    programas.length === 0 ? null : programas.length === 1 ? () => navegar(rutaPrograma(programas[0]!.id)) : () => setEligiendo(true)

  const accionDestacado = (e: EntrenamientoAgendado) => {
    // Un día que todavía no llegó solo se consulta: el detalle no deja empezarlo.
    if (e.estado === 'programado') navegar(rutaDetalleRutina(e.asignacion.id, e.dia.id, e.fecha))
    else navegar(rutaEntrenamientoActivo(e.asignacion.id, e.dia.id, e.fecha))
  }
  const abrirFila = (e: EntrenamientoAgendado) => {
    if (e.estado === 'completado' && e.sesion) navegar(rutaResumen(e.sesion.id))
    else navegar(rutaDetalleRutina(e.asignacion.id, e.dia.id, e.fecha))
  }

  const error = cliente.isError || asignaciones.isError || sesiones.isError
  const cargando = cliente.isPending || (cliente.data && (asignaciones.isPending || sesiones.isPending))

  return (
    <div className="space-y-5">
      <header className="animate-aparecer pt-2">
        <h1 className="text-[28px] leading-none font-bold tracking-[-0.025em]">Entrenamientos</h1>
        <p className="mt-1.5 text-[15px] text-tinta-suave">Tu programa y sesiones</p>
      </header>

      {error ? (
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void asignaciones.refetch()
            sesiones.refetch()
          }}
        />
      ) : cargando || !datos ? (
        <EstadoCarga etiqueta="Cargando tus entrenamientos" />
      ) : (
        <div className="animate-aparecer space-y-5">
          {datos.destacado ? (
            <TarjetaDestacada
              entrenamiento={datos.destacado}
              hoy={hoyISO}
              conPrograma={datos.conPrograma}
              alAccion={() => accionDestacado(datos.destacado!)}
            />
          ) : (
            datos.situacion !== 'con_entrenamientos' && <SinDestacado {...SIN_DESTACADO[datos.situacion]} />
          )}

          <nav aria-label="Accesos" className="grid grid-cols-2 gap-3">
            <Acceso
              icono={CalendarDays}
              titulo="Mi programa"
              texto={programas.length === 0 ? 'Sin programas asignados' : 'Ver tus rutinas'}
              alTocar={abrirProgramas}
            />
            <Acceso
              icono={ChartNoAxesColumnIncreasing}
              titulo="Historial"
              texto="Mis entrenamientos"
              alTocar={() => navegar(rutaHistorial())}
            />
          </nav>

          <SeccionSesionesHibridas clienteId={cliente.data?.id} hoy={hoyISO} alAbrir={(s) => navegar(rutaSesionHibrida(s.asignacion.id))} />

          {(datos.destacado || datos.proximos.length > 0) && (
            <section aria-labelledby="titulo-proximos" className="pt-1">
              <h2 id="titulo-proximos" className="text-[22px] font-semibold tracking-[-0.02em]">
                Próximos entrenamientos
              </h2>
              {datos.proximos.length > 0 ? (
                <ul className="mt-3 space-y-2.5" aria-labelledby="titulo-proximos">
                  {datos.proximos.map((e) => (
                    <FilaProximo key={e.id} entrenamiento={e} hoy={hoyISO} conPrograma={datos.conPrograma} alAbrir={() => abrirFila(e)} />
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[14px] text-tinta-suave">No hay más entrenamientos en los próximos 7 días.</p>
              )}
            </section>
          )}
        </div>
      )}

      {eligiendo && (
        <Hoja titulo="Mis programas" idTitulo="titulo-mis-programas" alCerrar={cerrarHoja}>
          <ul className="mt-3 space-y-2">
            {programas.map((a: AsignacionRutina) => (
              <FilaPrograma
                key={a.id}
                nombre={a.plantilla.nombre}
                estado={ETIQUETA_ESTADO_PROGRAMA[estadoDelPrograma(a, hoyISO)]}
                alAbrir={() => navegar(rutaPrograma(a.id))}
              />
            ))}
          </ul>
        </Hoja>
      )}
    </div>
  )
}
