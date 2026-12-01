import { useQuery } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import { useRepositorios } from '../repositorios'
import { clavesClientes } from './repositorio'

export function useClienteDelPerfil(perfilId: Id) {
  const { clientes } = useRepositorios()
  return useQuery({
    queryKey: clavesClientes.delPerfil(perfilId),
    queryFn: () => clientes.clienteDelPerfil(perfilId),
  })
}
