import type { AsignacionRutina, Id } from '@/domain/modelos'

export interface RepositorioAsignaciones {
  /** Asignaciones del cliente con su plantilla completa (días y ejercicios). */
  delCliente(clienteId: Id): Promise<AsignacionRutina[]>
}

export const clavesAsignaciones = {
  delCliente: (clienteId: Id) => ['asignaciones', 'del-cliente', clienteId] as const,
}
