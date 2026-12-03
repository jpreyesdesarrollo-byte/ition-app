import * as React from 'react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio, Esqueleto } from '@/core/ui/estados'
import { construirSemana, lunesDe } from '@/domain/semana'
import { programasEnCurso } from '@/domain/vigencia'
import { PlanSemanal } from '@/features/asignaciones/plan-semanal'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { OtraCosa, PlanPropio, SinRutina } from '@/features/catalogo/plan-propio'
import { SeccionSesionesHibridas } from '@/features/hibrido/lista-alumno'
import { MiPrograma } from '@/features/rutinas/mi-programa'
import { EntrenamientoDelDia } from '@/features/sesiones/entrenamiento-del-dia'
import { useFechasCompletadas, useFechasEnCurso } from '@/features/sesiones/usar-sesiones'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { iniciales, primerNombre } from '@/lib/saludo'
import { rutaDetalleRutina, rutaElegirPlan, rutaPrograma, rutaSesionHibrida, rutaSueltos } from '../rutas'

/** Inicio del cliente (celular): saludo, semana, entrenamiento destacado y programa. */
export default function InicioCliente() {
  const { sesion } = useSesion()
  const navegar = useNavigate()
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)
  const lunes = lunesDe(hoy)
  const [seleccionado, setSeleccionado] = React.useState(hoyISO)

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const clienteId = cliente.data?.id
  const asignaciones = useAsignacionesDelCliente(clienteId)
  const desde = aFechaISO(lunes)
  const hasta = aFechaISO(sumarDias(lunes, 6))
  const completadas = useFechasCompletadas(clienteId, desde, hasta)
  const enCurso = useFechasEnCurso(clienteId, desde, hasta)

  const semana = React.useMemo(
    () =>
      asignaciones.data && completadas.data && enCurso.data
        ? construirSemana(hoy, asignaciones.data, completadas.data, enCurso.data)
        : null,
    [hoy, asignaciones.data, completadas.data, enCurso.data],
  )

  // «Mi programa» muestra los programas que no terminaron (la regla de vigencia).
  const programas = React.useMemo(() => programasEnCurso(asignaciones.data ?? [], hoyISO), [asignaciones.data, hoyISO])

  // Sin rutina del profe: el plan que eligió el socio (o elegir uno).
  const propio = asignaciones.data?.find((a) => a.origen === 'socio')
  const conProfe = (asignaciones.data ?? []).some((a) => a.origen !== 'socio')

  const nombre = cliente.data?.nombre ?? sesion?.nombre ?? ''
  const dia = semana?.find((d) => d.fecha === seleccionado)

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-4">
        {nombre ? (
          <h1 className="animate-aparecer text-[26px] leading-tight font-semibold tracking-[-0.02em]">Hola, {primerNombre(nombre)}</h1>
        ) : (
          <Esqueleto className="h-8 w-40" />
        )}
        <Link to="/cliente/perfil" aria-label="Ir a mi perfil" className="shrink-0 rounded-full">
          {sesion?.foto ? (
            <img src={sesion.foto} alt="" className="size-11 rounded-full object-cover" />
          ) : (
            <span className="flex size-11 items-center justify-center rounded-full bg-tinta text-[15px] font-semibold text-tinta-invertida">
              {iniciales(nombre)}
            </span>
          )}
        </Link>
      </header>

      <Contenido
        cargando={cliente.isPending || asignaciones.isPending || completadas.isPending || enCurso.isPending}
        error={cliente.isError || asignaciones.isError || completadas.isError || enCurso.isError}
        sinFicha={cliente.isSuccess && !cliente.data}
        reintentar={() => {
          void cliente.refetch()
          void asignaciones.refetch()
          void completadas.refetch()
          void enCurso.refetch()
        }}
      >
        {semana && asignaciones.data && !conProfe && clienteId && (
          <div className="space-y-5">
            {propio ? (
              <PlanPropio asignacion={propio} clienteId={clienteId} hoyISO={hoyISO} alAbrir={(diaId) => navegar(rutaDetalleRutina(propio.id, diaId, hoyISO))} />
            ) : (
              <SinRutina alElegir={() => navegar(rutaElegirPlan())} />
            )}
            <OtraCosa a={rutaSueltos()} />
            {propio && (
              <div className="pt-3">
                <MiPrograma asignaciones={[propio]} alAbrir={(a) => navegar(rutaPrograma(a.id))} />
              </div>
            )}
          </div>
        )}
        {semana && asignaciones.data && conProfe && (
          <div className="space-y-5">
            <PlanSemanal semana={semana} seleccionado={seleccionado} alSeleccionar={setSeleccionado} />
            {dia && (
              <EntrenamientoDelDia
                key={dia.fecha}
                dia={dia}
                hoyISO={hoyISO}
                alAccion={(d) =>
                  d.entrenamiento && navegar(rutaDetalleRutina(d.entrenamiento.asignacionId, d.entrenamiento.dia.id, d.fecha))
                }
              />
            )}
            <OtraCosa a={rutaSueltos()} />
            <SeccionSesionesHibridas
              clienteId={clienteId}
              hoy={hoyISO}
              fecha={seleccionado}
              titulo="Sesión híbrida del día"
              alAbrir={(s) => navegar(rutaSesionHibrida(s.asignacion.id))}
            />
            {programas.length > 0 && (
              <div className="pt-3">
                <MiPrograma asignaciones={programas} alAbrir={(a) => navegar(rutaPrograma(a.id))} />
              </div>
            )}
          </div>
        )}
      </Contenido>
    </div>
  )
}

function Contenido(props: { cargando: boolean; error: boolean; sinFicha: boolean; reintentar: () => void; children: React.ReactNode }) {
  if (props.error) return <EstadoError alReintentar={props.reintentar} />
  if (props.sinFicha) {
    return <EstadoVacio titulo="Tu cuenta todavía no está vinculada" texto="Pedile a tu entrenador que te sume como cliente." />
  }
  if (props.cargando) return <EstadoCarga etiqueta="Cargando tu semana" />
  return <>{props.children}</>
}
