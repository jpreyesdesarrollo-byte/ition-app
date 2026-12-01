import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSesion } from '@/core/auth/contexto'
import type { EjecucionHibrida } from '@/domain/hibrido/ejecucion'
import type { AsignacionHibrida, FichaCompetitiva, SesionPlanificada } from '@/domain/hibrido/modelos'
import type { Id } from '@/domain/modelos'
import { useRepositorios } from '../repositorios'

/**
 * Consultas del entrenamiento por bloques. Todas cuelgan de la clave
 * `hibrido`: después de guardar algo alcanza con invalidarla.
 */

export function useBiblioteca() {
  const { hibrido } = useRepositorios()
  return useQuery({ queryKey: ['hibrido', 'biblioteca'], queryFn: () => hibrido.biblioteca(), staleTime: Infinity })
}

export function useEntrenadorDelPerfil(perfilId: Id | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'entrenador', perfilId],
    queryFn: () => hibrido.entrenadorDelPerfil(perfilId!),
    enabled: !!perfilId,
  })
}

export function useClientesDelEntrenador(entrenadorId: Id | null | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'clientes', entrenadorId],
    queryFn: () => hibrido.clientesDelEntrenador(entrenadorId!),
    enabled: !!entrenadorId,
  })
}

export function usePlanes(entrenadorId: Id | null | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'planes', entrenadorId],
    queryFn: () => hibrido.planesDelEntrenador(entrenadorId!),
    enabled: !!entrenadorId,
  })
}

export function usePlan(id: Id | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({ queryKey: ['hibrido', 'plan', id], queryFn: () => hibrido.plan(id!), enabled: !!id })
}

export function useAsignacionesDelEntrenador(entrenadorId: Id | null | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'asignaciones', 'entrenador', entrenadorId],
    queryFn: () => hibrido.asignacionesDelEntrenador(entrenadorId!),
    enabled: !!entrenadorId,
  })
}

export interface SesionHibridaDelAlumno {
  asignacion: AsignacionHibrida
  plan: SesionPlanificada
  /** La última ejecución de esa asignación (en curso o terminada), si hay. */
  ejecucion: EjecucionHibrida | null
}

/** Sesiones por bloques asignadas a un alumno, con su plan y lo que entrenó. */
export function useSesionesHibridasDelCliente(clienteId: Id | null | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'cliente', clienteId],
    enabled: !!clienteId,
    queryFn: async (): Promise<SesionHibridaDelAlumno[]> => {
      const [asignaciones, ejecuciones] = await Promise.all([
        hibrido.asignacionesDelCliente(clienteId!),
        hibrido.ejecucionesDelCliente(clienteId!),
      ])
      const planes = new Map<Id, SesionPlanificada | null>()
      for (const a of asignaciones) if (!planes.has(a.planId)) planes.set(a.planId, await hibrido.plan(a.planId))
      return asignaciones.flatMap((a) => {
        const plan = planes.get(a.planId)
        if (!plan || a.estado !== 'programada') return []
        const propias = ejecuciones
          .filter((e) => e.asignacionId === a.id && e.estado !== 'abandonada')
          .sort((x, y) => y.actualizadaEn.localeCompare(x.actualizadaEn))
        return [{ asignacion: a, plan, ejecucion: propias[0] ?? null }]
      })
    },
  })
}

export function useEjecucionesDelCliente(clienteId: Id | null | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({
    queryKey: ['hibrido', 'ejecuciones', clienteId],
    queryFn: () => hibrido.ejecucionesDelCliente(clienteId!),
    enabled: !!clienteId,
  })
}

export function useEjecucion(id: Id | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({ queryKey: ['hibrido', 'ejecucion', id], queryFn: () => hibrido.ejecucion(id!), enabled: !!id })
}

export function useFichaCompetitiva(clienteId: Id | undefined) {
  const { hibrido } = useRepositorios()
  return useQuery({ queryKey: ['hibrido', 'ficha', clienteId], queryFn: () => hibrido.fichaCompetitiva(clienteId!), enabled: !!clienteId })
}

/** Guardar algo y refrescar las consultas híbridas. */
export function useGuardarHibrido() {
  const { hibrido } = useRepositorios()
  const queryClient = useQueryClient()
  return React.useMemo(() => {
    const refrescar = () => queryClient.invalidateQueries({ queryKey: ['hibrido'] })
    return {
      plan: async (p: SesionPlanificada) => {
        await hibrido.guardarPlan(p)
        queryClient.setQueryData(['hibrido', 'plan', p.id], p)
        await refrescar()
      },
      borrarPlan: async (id: Id) => {
        await hibrido.borrarPlan(id)
        await refrescar()
      },
      asignaciones: async (a: AsignacionHibrida[]) => {
        await hibrido.guardarAsignaciones(a)
        await refrescar()
      },
      ficha: async (f: FichaCompetitiva) => {
        await hibrido.guardarFichaCompetitiva(f)
        await refrescar()
      },
      ejecucion: async (e: EjecucionHibrida) => {
        await hibrido.guardarEjecucion(e)
        queryClient.setQueryData(['hibrido', 'ejecucion', e.id], e)
        await refrescar()
      },
    }
  }, [hibrido, queryClient])
}

/** El entrenador que usa la app (por su perfil). */
export function useEntrenadorActual() {
  const { sesion } = useSesion()
  return useEntrenadorDelPerfil(sesion?.usuarioId)
}
