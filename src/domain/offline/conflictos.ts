/**
 * Política de conflictos entre lo registrado en el dispositivo y lo que hay
 * en el servidor.
 *
 * - Registrar una serie o iniciar una sesión no genera conflictos: cada
 *   registro tiene id propio y el servidor lo aplica una sola vez.
 * - Un conflicto aparece al EDITAR algo que cambió en el servidor después de
 *   que el dispositivo lo leyó (versionBase ≠ versión remota).
 * - Lo que registró el cliente durante el entrenamiento manda sobre sus
 *   propios datos (repeticiones, carga, completada) si el servidor no los
 *   cambió por otra vía.
 * - Si el entrenador editó el mismo registro, no se pisa nada: queda en
 *   conflicto para que se decida con los dos valores a la vista.
 */
export type DecisionConflicto =
  | { tipo: 'aplicar_local' }
  | { tipo: 'conservar_remoto' }
  | { tipo: 'preguntar'; motivo: string }

export interface VersionRegistro {
  version: number
  editadoPor: 'cliente' | 'entrenador'
}

export function resolverConflicto(
  versionBase: number | null,
  remoto: VersionRegistro | null,
  tipoOperacion: 'crear' | 'editar' | 'eliminar',
): DecisionConflicto {
  // El registro no existe en el servidor.
  if (!remoto) {
    return tipoOperacion === 'crear' ? { tipo: 'aplicar_local' } : { tipo: 'conservar_remoto' }
  }
  // Crear algo que ya existe = reenvío de la misma operación.
  if (tipoOperacion === 'crear') return { tipo: 'conservar_remoto' }
  // Nadie lo tocó desde que el dispositivo lo leyó.
  if (versionBase !== null && versionBase === remoto.version) return { tipo: 'aplicar_local' }
  if (remoto.editadoPor === 'entrenador') {
    return { tipo: 'preguntar', motivo: 'Tu entrenador modificó este registro mientras estabas sin conexión.' }
  }
  // Cambió por otra edición del mismo cliente (por ejemplo, otro dispositivo).
  return tipoOperacion === 'eliminar'
    ? { tipo: 'preguntar', motivo: 'Este registro cambió en otro dispositivo.' }
    : { tipo: 'aplicar_local' }
}
