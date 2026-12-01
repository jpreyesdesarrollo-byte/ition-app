import { useQuery } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import { useRepositorios } from '../repositorios'
import { clavesAsignaciones } from './repositorio'

export function useAsignacionesDelCliente(clienteId: Id | undefined) {
  const { asignaciones } = useRepositorios()
  return useQuery({
    queryKey: clavesAsignaciones.delCliente(clienteId ?? ''),
    queryFn: () => asignaciones.delCliente(clienteId as Id),
    enabled: !!clienteId,
  })
}
