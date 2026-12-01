import type { Cliente, Id } from '@/domain/modelos'

export interface RepositorioClientes {
  /** La ficha de cliente vinculada a un usuario (null si no tiene). */
  clienteDelPerfil(perfilId: Id): Promise<Cliente | null>
}

export const clavesClientes = {
  delPerfil: (perfilId: Id) => ['clientes', 'del-perfil', perfilId] as const,
}
