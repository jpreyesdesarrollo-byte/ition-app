/**
 * Cómo entra una pantalla (tacto de iPhone, 23/12/2026). Pieza reutilizable.
 * - adelante: una pantalla de una tarea (detalle, ficha, elegir plan…) entra desde la derecha.
 * - fundido: entre pestañas de la barra.
 * - atras: volver (botón o gesto del iPhone, que ya anima): un fundido corto.
 * - ninguna: reemplazar la pantalla (cambiar de día) o con «reducir movimiento».
 */
export type Entrada = 'adelante' | 'atras' | 'fundido' | 'ninguna'

export function tipoDeEntrada(p: { navegacion: 'PUSH' | 'POP' | 'REPLACE'; aPestana: boolean; reducido: boolean }): Entrada {
  if (p.reducido || p.navegacion === 'REPLACE') return 'ninguna'
  if (p.navegacion === 'POP') return 'atras'
  return p.aPestana ? 'fundido' : 'adelante'
}
