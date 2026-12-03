import * as React from 'react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio, Esqueleto } from '@/core/ui/estados'
import type { Id } from '@/domain/modelos'
import { construirSemana, lunesDe } from '@/domain/semana'
import { programasEnCurso } from '@/domain/vigencia'
import { PlanSemanal } from '@/features/asignaciones/plan-semanal'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { HojaCambiarHoy, SinRutina, usePlanPropioHoy } from '@/features/catalogo/plan-propio'
import { SeccionSesionesHibridas } from '@/features/hibrido/lista-alumno'
import { MiPrograma } from '@/features/rutinas/mi-programa'
import { DescansoDelDia, EntrenamientoDelDia, FilaAccion } from '@/features/sesiones/entrenamiento-del-dia'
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
  const planPropio = conProfe ? undefined : propio
  const planHoy = usePlanPropioHoy(planPropio, clienteId, hoyISO)
  const [elegidoHoy, setElegidoHoy] = React.useState<Id | null>(null)
  const [cambiando, setCambiando] = React.useState(false)

  const nombre = cliente.data?.nombre ?? sesion?.nombre ?? ''
  const dia = semana?.find((d) => d.fecha === seleccionado)

  // Con plan propio, hoy toca el día que sigue al último registrado (o el que eligió).
  let entrenamiento = dia?.entrenamiento ?? null
  let estado = dia?.estado ?? 'descanso'
  if (planPropio && seleccionado === hoyISO && planHoy.sugerido) {
    const delPlan = planPropio.plantilla.dias.find((d) => d.id === (elegidoHoy ?? planHoy.sugerido))
    if (delPlan) {
      entrenamiento = { asignacionId: planPropio.id, rutina: planPropio.plantilla.nombre, foto: planPropio.plantilla.foto, dia: delPlan }
      estado = planHoy.estadoDe(delPlan.id)
    }
  }
  const esHoy = seleccionado === hoyISO
  const programa = planPropio ? [planPropio] : programas

  return (
    <div className="space-y-6 px-1">
      <header className="flex items-center justify-between gap-4">
        {nombre ? (
          <h1 className="animate-aparecer truncate text-[23px] leading-tight font-semibold tracking-[-0.02em]">Hola, {primerNombre(nombre)}</h1>
        ) : (
          <Esqueleto className="h-7 w-40" />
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
        cargando={cliente.isPending || asignaciones.isPending || completadas.isPending || enCurso.isPending || planHoy.cargando}
        error={cliente.isError || asignaciones.isError || completadas.isError || enCurso.isError}
        sinFicha={cliente.isSuccess && !cliente.data}
        reintentar={() => {
          void cliente.refetch()
          void asignaciones.refetch()
          void completadas.refetch()
          void enCurso.refetch()
        }}
      >
        {semana && asignaciones.data && asignaciones.data.length === 0 && (
          <div className="space-y-5">
            <SinRutina alElegir={() => navegar(rutaElegirPlan())} />
            <FilaAccion texto="Entrenar algo hoy" alTocar={() => navegar(rutaSueltos())} />
          </div>
        )}
        {semana && asignaciones.data && asignaciones.data.length > 0 && (
          <div className="space-y-6">
            <PlanSemanal
              // Con plan propio los días son sugeridos: uno que pasó sin entrenar no queda «sin registro».
              semana={planPropio ? semana.map((d) => (d.estado === 'no_realizado' ? { ...d, estado: 'descanso' as const } : d)) : semana}
              seleccionado={seleccionado}
              alSeleccionar={setSeleccionado}
            />
            {entrenamiento ? (
              <EntrenamientoDelDia
                fecha={seleccionado}
                hoyISO={hoyISO}
                estado={estado}
                dia={entrenamiento.dia}
                foto={entrenamiento.foto}
                alVerRutina={() => navegar(rutaDetalleRutina(entrenamiento.asignacionId, entrenamiento.dia.id, seleccionado))}
                alCambiar={esHoy ? () => (planPropio ? setCambiando(true) : navegar(rutaSueltos())) : null}
              />
            ) : (
              <DescansoDelDia fecha={seleccionado} hoyISO={hoyISO} alEntrenar={esHoy ? () => navegar(rutaSueltos()) : null} />
            )}
            {conProfe && (
              <SeccionSesionesHibridas
                clienteId={clienteId}
                hoy={hoyISO}
                fecha={seleccionado}
                titulo="Sesión híbrida del día"
                alAbrir={(s) => navegar(rutaSesionHibrida(s.asignacion.id))}
              />
            )}
            {programa.length > 0 && <MiPrograma asignaciones={programa} alAbrir={(a) => navegar(rutaPrograma(a.id))} />}
          </div>
        )}
      </Contenido>

      {cambiando && planPropio && entrenamiento && (
        <HojaCambiarHoy
          asignacion={planPropio}
          sugerido={planHoy.sugerido}
          actual={entrenamiento.dia.id}
          aOtraCosa={rutaSueltos()}
          alElegir={(diaId) => {
            setElegidoHoy(diaId === planHoy.sugerido ? null : diaId)
            setCambiando(false)
          }}
          alCerrar={() => setCambiando(false)}
        />
      )}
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
