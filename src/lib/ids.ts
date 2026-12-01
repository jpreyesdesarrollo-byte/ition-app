/**
 * Identificadores generados en el dispositivo (UUID v4).
 * Los registros que nacen sin conexión (sesiones, series, mediciones)
 * llevan su id desde el primer momento: así el servidor puede reconocer un
 * reenvío y no duplicar.
 */
export function nuevoId(): string {
  return crypto.randomUUID()
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function esUuid(valor: string): boolean {
  return UUID.test(valor)
}
