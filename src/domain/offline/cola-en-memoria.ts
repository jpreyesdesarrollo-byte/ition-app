import type { ColaOperaciones } from './contratos'
import type { EstadoOperacion, OperacionPendiente } from './operaciones'

/**
 * Implementación de referencia de la cola, en memoria.
 * Sirve para fijar el comportamiento con pruebas; NO es la de producción
 * (no sobrevive al cierre de la app). La real va sobre IndexedDB y tiene que
 * pasar las mismas pruebas.
 */
export function crearColaEnMemoria(): ColaOperaciones {
  const ops = new Map<string, OperacionPendiente>()
  const oyentes = new Set<() => void>()
  const avisar = () => oyentes.forEach((f) => f())

  return {
    async encolar(op) {
      if (ops.has(op.id)) return
      ops.set(op.id, { ...op })
      avisar()
    },
    async proximas(limite) {
      return [...ops.values()]
        .filter((o) => o.estado === 'pendiente' || o.estado === 'error')
        .sort((a, b) => a.creadaEn.localeCompare(b.creadaEn))
        .slice(0, limite)
    },
    async marcar(id, estado, error = null) {
      const op = ops.get(id)
      if (!op) return
      const intentos = estado === 'error' ? op.intentos + 1 : op.intentos
      ops.set(id, { ...op, estado, intentos, ultimoError: error })
      avisar()
    },
    async limpiarConfirmadas() {
      let n = 0
      for (const [id, op] of ops) {
        if (op.estado === 'confirmada') {
          ops.delete(id)
          n++
        }
      }
      if (n) avisar()
      return n
    },
    async contar() {
      const conteo: Record<EstadoOperacion, number> = { pendiente: 0, enviando: 0, confirmada: 0, error: 0, conflicto: 0 }
      for (const op of ops.values()) conteo[op.estado]++
      return conteo
    },
    observar(alCambiar) {
      oyentes.add(alCambiar)
      return () => oyentes.delete(alCambiar)
    },
  }
}
