import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { aplicarEjecucion, crearEjecucion, ponerAlDia, type AccionEjecucion, type EjecucionHibrida } from '@/domain/hibrido/ejecucion'
import type { AsignacionHibrida, SesionPlanificada } from '@/domain/hibrido/modelos'
import type { Id } from '@/domain/modelos'
import { SesionNoDisponible, sesionDisponible } from '@/domain/sesion-activa'
import { aFechaISO } from '@/lib/fechas'
import { nuevoId } from '@/lib/ids'
import { useRepositorios } from '../repositorios'
import type { RepositorioHibrido } from './repositorio'

export type EstadoEjecucionCarga = { tipo: 'cargando' } | { tipo: 'lista'; ejecucion: EjecucionHibrida } | { tipo: 'error'; mensaje: string }

/** Evita crear dos ejecuciones si la pantalla se monta dos veces seguidas. */
const enPreparacion = new Map<string, Promise<EjecucionHibrida>>()

async function crearORecuperar(repo: RepositorioHibrido, clienteId: Id, asignacion: AsignacionHibrida, plan: SesionPlanificada) {
  if (!sesionDisponible(asignacion.fecha, aFechaISO(new Date()))) throw new SesionNoDisponible(asignacion.fecha)
  const previas = (await repo.ejecucionesDeAsignacion(asignacion.id)).filter((e) => e.estado !== 'abandonada')
  const existente = previas.sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0]
  if (existente) return existente
  const e = crearEjecucion({
    id: nuevoId(),
    clienteId,
    asignacionId: asignacion.id,
    fecha: asignacion.fecha,
    plan,
    movimientos: await repo.biblioteca(),
    ahora: new Date(),
  })
  await repo.guardarEjecucion(e)
  return e
}

/**
 * Abre (o retoma) la ejecución de una sesión por bloques. Cada acción pasa
 * por el dominio y se guarda en el dispositivo antes de seguir. Un tic de
 * reloj cierra los descansos cumplidos; al volver a la pestaña o abrir la
 * app se recalcula contra el reloj, sin contar dos veces.
 */
export function useEjecucionHibrida(p: { clienteId: Id | undefined; asignacion: AsignacionHibrida | undefined; plan: SesionPlanificada | undefined }) {
  const { hibrido } = useRepositorios()
  const queryClient = useQueryClient()
  const [estado, setEstado] = React.useState<EstadoEjecucionCarga>({ tipo: 'cargando' })
  const actual = React.useRef<EjecucionHibrida | null>(null)
  const guardado = React.useRef<Promise<void>>(Promise.resolve())

  const guardar = React.useCallback(
    (siguiente: EjecucionHibrida, previa: EjecucionHibrida | null) => {
      actual.current = siguiente
      setEstado({ tipo: 'lista', ejecucion: siguiente })
      guardado.current = guardado.current
        .then(() => hibrido.guardarEjecucion(siguiente))
        .then(() => {
          if (!previa || siguiente.estado !== previa.estado) void queryClient.invalidateQueries({ queryKey: ['hibrido'] })
        })
        .catch(() => setEstado({ tipo: 'error', mensaje: 'No se pudo guardar en el dispositivo. Revisá el espacio disponible.' }))
    },
    [hibrido, queryClient],
  )

  // La ejecución se abre por ids: refrescar la lista de sesiones no la reabre.
  const datos = React.useRef(p)
  React.useEffect(() => {
    datos.current = p
  })
  const clienteId = p.clienteId
  const asignacionId = p.asignacion?.id
  const planId = p.plan?.id
  React.useEffect(() => {
    const { asignacion, plan } = datos.current
    if (!clienteId || !asignacion || !plan || !asignacionId || !planId) return
    let vigente = true
    let promesa = enPreparacion.get(asignacion.id)
    if (!promesa) {
      promesa = crearORecuperar(hibrido, clienteId, asignacion, plan).finally(() => enPreparacion.delete(asignacion.id))
      enPreparacion.set(asignacion.id, promesa)
    }
    promesa.then(
      (e) => {
        if (!vigente) return
        const alDia = ponerAlDia(e, new Date())
        if (alDia !== e) guardar(alDia, e)
        else {
          actual.current = e
          setEstado({ tipo: 'lista', ejecucion: e })
        }
        void queryClient.invalidateQueries({ queryKey: ['hibrido'] })
      },
      (error: unknown) => vigente && setEstado({ tipo: 'error', mensaje: error instanceof Error ? error.message : 'No se pudo abrir el entrenamiento.' }),
    )
    return () => {
      vigente = false
    }
  }, [clienteId, asignacionId, planId, hibrido, guardar, queryClient])

  const despachar = React.useCallback(
    (accion: AccionEjecucion) => {
      const previa = actual.current
      if (!previa) return
      const siguiente = aplicarEjecucion(previa, accion, new Date())
      if (siguiente !== previa) guardar(siguiente, previa)
    },
    [guardar],
  )

  // Descansos e intervalos cumplidos: se cierran una sola vez, también al volver a la app.
  React.useEffect(() => {
    const revisar = () => {
      const previa = actual.current
      if (!previa || previa.estado !== 'en_curso') return
      const alDia = ponerAlDia(previa, new Date())
      if (alDia !== previa) {
        navigator.vibrate?.(180)
        guardar(alDia, previa)
      }
    }
    const intervalo = window.setInterval(revisar, 500)
    const alVolver = () => document.visibilityState === 'visible' && revisar()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [guardar])

  const esperarGuardado = React.useCallback(() => guardado.current, [])
  return { estado, despachar, esperarGuardado }
}

/** Fuerza un render periódico para mostrar los relojes (sin guardar nada). */
export function useTic(activo: boolean, ms = 250) {
  const [, setTic] = React.useState(0)
  React.useEffect(() => {
    if (!activo) return
    const id = window.setInterval(() => setTic((t) => t + 1), ms)
    return () => window.clearInterval(id)
  }, [activo, ms])
}
