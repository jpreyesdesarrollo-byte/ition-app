import * as React from 'react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio, Esqueleto } from '@/core/ui/estados'
import { queToca, seguimientoDe } from '@/domain/seguimiento'
import { construirSemana, lunesDe } from '@/domain/semana'
import { programasEnCurso } from '@/domain/vigencia'
import { PlanSemanal } from '@/features/asignaciones/plan-semanal'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { HoyOtraCosa } from '@/features/biblioteca/hoy-otra-cosa'
import { SinRutina, usePlanPropioHoy } from '@/features/catalogo/plan-propio'
import { SeccionSesionesHibridas } from '@/features/hibrido/lista-alumno'
import { MiPrograma } from '@/features/rutinas/mi-programa'
import { DescansoDelDia, EntrenamientoDelDia, FilaAccion } from '@/features/sesiones/entrenamiento-del-dia'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { useFechasCompletadas, useFechasEnCurso } from '@/features/sesiones/usar-sesiones'
import { aFechaISO, desdeFechaISO, nombreDia, sumarDias } from '@/lib/fechas'
import { iniciales, primerNombre } from '@/lib/saludo'
import { rutaDetalleRutina, rutaElegirPlan, rutaEntrenarHoy, rutaPrograma, rutaSesionHibrida } from '../rutas'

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

  // La rutina que va en orden: la del profe, o (sin profe) el plan que eligió el socio.
  const propio = asignaciones.data?.find((a) => a.origen === 'socio')
  const deProfe = programas.filter((a) => a.origen !== 'socio' && a.origen !== 'suelto')
  const conProfe = (asignaciones.data ?? []).some((a) => a.origen !== 'socio')
  const planPropio = conProfe ? undefined : propio
  const enOrden = conProfe ? deProfe.find((a) => seguimientoDe(a) === 'orden') : propio
  const planHoy = usePlanPropioHoy(enOrden, clienteId, hoyISO)
  const historial = useHistorial(clienteId)

  const nombre = cliente.data?.nombre ?? sesion?.nombre ?? ''
  const dia = semana?.find((d) => d.fecha === seleccionado)
  const esHoy = seleccionado === hoyISO

  // En orden, hoy toca el día que sigue al último registrado: no hay días salteados.
  let entrenamiento = dia?.entrenamiento ?? null
  let estado = dia?.estado ?? 'descanso'
  let contexto: string | null = null
  if (enOrden && esHoy && planHoy.sugerido) {
    const i = enOrden.plantilla.dias.findIndex((d) => d.id === planHoy.sugerido)
    const delPlan = enOrden.plantilla.dias[i]
    if (delPlan) {
      entrenamiento = { asignacionId: enOrden.id, rutina: enOrden.plantilla.nombre, foto: enOrden.plantilla.foto, dia: delPlan }
      estado = planHoy.estadoDe(delPlan.id)
      contexto = `Te sigue en tu ${enOrden.origen === 'socio' ? 'plan' : 'rutina'} · día ${i + 1} de ${enOrden.plantilla.dias.length}`
    }
  }

  // En orden, un día que pasó muestra lo que se entrenó ese día.
  if (enOrden && !esHoy && !entrenamiento && seleccionado < hoyISO) {
    const hecha = historial.data?.find((x) => x.asignacionId === enOrden.id && x.fecha === seleccionado && x.estado === 'completada')
    const delPlan = hecha && enOrden.plantilla.dias.find((d) => d.id === hecha.diaId)
    if (delPlan) {
      entrenamiento = { asignacionId: enOrden.id, rutina: enOrden.plantilla.nombre, foto: enOrden.plantilla.foto, dia: delPlan }
      estado = 'completado'
    }
  }

  // Con días fijos y hoy sin nada: cuándo es el próximo, y hacerlo hoy.
  const proximo = React.useMemo(() => {
    if (!historial.data) return null
    const opciones = deProfe
      .filter((a) => seguimientoDe(a) === 'dias_fijos')
      .map((a) => ({ a, t: queToca(a, historial.data, hoy) }))
      .filter((x) => x.t.fecha && x.t.fecha > hoyISO)
      .sort((x, y) => x.t.fecha!.localeCompare(y.t.fecha!))
    const p = opciones[0]
    const d = p && p.a.plantilla.dias.find((x) => x.id === p.t.diaId)
    if (!p || !d) return null
    return {
      texto: `El ${nombreDia(desdeFechaISO(p.t.fecha!), 'long')} te toca ${d.nombre}`,
      alHacerHoy: () => navegar(rutaDetalleRutina(p.a.id, d.id, hoyISO)),
    }
  }, [historial.data, deProfe, hoy, hoyISO, navegar])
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
        cargando={cliente.isPending || asignaciones.isPending || completadas.isPending || enCurso.isPending || planHoy.cargando || historial.isPending}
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
            <FilaAccion texto="Entrenar algo hoy" alTocar={() => navegar(rutaEntrenarHoy())} />
          </div>
        )}
        {semana && asignaciones.data && asignaciones.data.length > 0 && (
          <div className="space-y-6">
            <PlanSemanal
              // En orden los días son sugeridos: uno que pasó sin entrenar no queda «sin registro».
              semana={enOrden ? semana.map((d) => (d.estado === 'no_realizado' ? { ...d, estado: 'descanso' as const } : d)) : semana}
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
                contexto={contexto}
              />
            ) : (
              <DescansoDelDia fecha={seleccionado} hoyISO={hoyISO} proximo={esHoy ? proximo : null} />
            )}
            {esHoy && <HoyOtraCosa aZona={(z) => rutaEntrenarHoy({ zonas: [z] })} aTodo={rutaEntrenarHoy()} />}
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
