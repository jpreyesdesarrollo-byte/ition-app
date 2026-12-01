import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import { aplicar, type Sensacion, type SesionActiva } from '@/domain/sesion-activa'
import type { FechaISO } from '@/lib/fechas'
import { useHistorial } from './usar-historial'
import { useRepositorios } from '../repositorios'

/**
 * Una sesión terminada, por id: la del dispositivo o la del historial (la
 * versión más nueva). Junto con el historial completo, para comparar.
 */
export function useSesionTerminada(clienteId: Id | undefined, sesionId: Id) {
  const { sesionesLocales } = useRepositorios()
  const historial = useHistorial(clienteId)
  const local = useQuery({
    queryKey: ['sesiones', 'local', sesionId],
    queryFn: async () => (await sesionesLocales.obtener(sesionId)) ?? null,
  })
  const remota = historial.data?.find((s) => s.id === sesionId) ?? null
  const sesion: SesionActiva | null =
    [local.data, remota].filter((s): s is SesionActiva => !!s).sort((a, b) => b.version - a.version)[0] ?? null

  return {
    sesion,
    historial: historial.data ?? [],
    cargando: local.isPending || (!!clienteId && historial.isPending),
    error: local.isError || historial.isError,
    reintentar: () => {
      void local.refetch()
      void historial.refetch()
    },
  }
}

/** Guarda en el dispositivo cómo se sintió la persona; la sesión queda lista para sincronizar. */
export function useGuardarSensacion() {
  const { sesionesLocales } = useRepositorios()
  const queryClient = useQueryClient()
  return React.useCallback(
    async (sesion: SesionActiva, valor: Sensacion | null) => {
      const nueva = aplicar(sesion, { tipo: 'sesion.sensacion', valor }, new Date())
      if (nueva === sesion) return
      queryClient.setQueryData(['sesiones', 'local', sesion.id], nueva)
      await sesionesLocales.guardar(nueva)
      await queryClient.invalidateQueries({ queryKey: ['sesiones'] })
    },
    [sesionesLocales, queryClient],
  )
}

/** La sesión completada de ese día de rutina en esa fecha (para «Ver resumen»). */
export function useSesionCompletadaDel(clienteId: Id | undefined, asignacionId: Id, diaId: Id, fecha: FechaISO | null) {
  const historial = useHistorial(clienteId)
  if (!fecha) return null
  return (
    historial.data
      ?.filter((s) => s.asignacionId === asignacionId && s.diaId === diaId && s.fecha === fecha)
      .sort((a, b) => (b.finalizadaEn ?? '').localeCompare(a.finalizadaEn ?? ''))[0] ?? null
  )
}
