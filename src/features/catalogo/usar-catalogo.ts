import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AsignacionRutina, Id } from '@/domain/modelos'
import { aFechaISO } from '@/lib/fechas'
import { useAsignacionesDelCliente } from '../asignaciones/usar-asignaciones'
import { asignacionDeSuelto, esSuelto, idDeSuelto } from './convertir'
import { clavesAsignaciones } from '../asignaciones/repositorio'
import { useRepositorios } from '../repositorios'
import { clavesCatalogo } from './repositorio'

/** La biblioteca de ejercicios del club. */
export function useEjercicios() {
  const { catalogo } = useRepositorios()
  return useQuery({ queryKey: clavesCatalogo.ejercicios(), queryFn: () => catalogo.ejercicios(), staleTime: 10 * 60_000 })
}

export function useCatalogo(habilitado = true) {
  const { catalogo } = useRepositorios()
  return useQuery({ queryKey: clavesCatalogo.catalogo(), queryFn: () => catalogo.catalogo(), staleTime: 10 * 60_000, enabled: habilitado })
}

/**
 * Las asignaciones del socio para abrir un día de rutina. Si el id es el de un
 * entrenamiento suelto, lo arma desde el catálogo: el detalle y el
 * entrenamiento serie por serie son los mismos.
 */
export function useAsignacionesParaEntrenar(clienteId: Id | undefined, asignacionId: Id) {
  const suelto = esSuelto(asignacionId)
  const asignaciones = useAsignacionesDelCliente(suelto ? undefined : clienteId)
  const catalogo = useCatalogo(suelto && !!clienteId)
  const data = React.useMemo<AsignacionRutina[] | undefined>(() => {
    if (!suelto) return asignaciones.data
    if (!catalogo.data || !clienteId) return undefined
    const item = catalogo.data.sueltos.find((x) => idDeSuelto(x.id) === asignacionId)
    return item ? [asignacionDeSuelto(item, clienteId, aFechaISO(new Date()))] : []
  }, [suelto, asignaciones.data, catalogo.data, clienteId, asignacionId])
  const q = suelto ? catalogo : asignaciones
  return { data, isPending: q.isPending, isError: q.isError, refetch: q.refetch }
}

export function useElegirPlan(clienteId: Id | undefined) {
  const { catalogo } = useRepositorios()
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (planId: Id) => catalogo.elegirPlan(clienteId as Id, planId),
    onSuccess: () => cliente.invalidateQueries({ queryKey: clavesAsignaciones.delCliente(clienteId ?? '') }),
  })
}
