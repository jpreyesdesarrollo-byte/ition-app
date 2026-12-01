import type { Id } from '../modelos'
import type { EstadoOperacion, OperacionPendiente } from './operaciones'

/**
 * Contratos de la arquitectura sin conexión. Esta etapa define las piezas;
 * las implementaciones reales llegan después:
 *
 *   AlmacenLocal      → IndexedDB (nunca localStorage para entrenamientos)
 *   ColaOperaciones   → IndexedDB, misma base que el almacén
 *   TransporteRemoto  → Supabase (upsert idempotente por id)
 *   Sincronizador     → coordina cola + transporte + conectividad
 *
 * Recuperación al cerrar la app: todo lo que está en la cola o en el almacén
 * sobrevive porque vive en IndexedDB; al abrir, el sincronizador retoma las
 * operaciones que quedaron en «enviando» como «pendiente».
 */

/** Registros que el cliente necesita tener en el dispositivo para entrenar sin conexión. */
export interface AlmacenLocal {
  /** Guarda o reemplaza un registro por su id. */
  guardar<T extends { id: Id }>(coleccion: ColeccionLocal, registro: T): Promise<void>
  leer<T>(coleccion: ColeccionLocal, id: Id): Promise<T | null>
  listar<T>(coleccion: ColeccionLocal, filtro?: (r: T) => boolean): Promise<T[]>
  eliminar(coleccion: ColeccionLocal, id: Id): Promise<void>
}

export type ColeccionLocal = 'asignaciones' | 'sesiones' | 'series' | 'mediciones'

export interface ColaOperaciones {
  /** Agrega una operación. Si ya existe una con el mismo id, no hace nada (idempotente). */
  encolar(op: OperacionPendiente): Promise<void>
  /** Las próximas a enviar, en orden de creación. */
  proximas(limite: number): Promise<OperacionPendiente[]>
  marcar(id: Id, estado: EstadoOperacion, error?: string | null): Promise<void>
  /** Saca de la cola las confirmadas. */
  limpiarConfirmadas(): Promise<number>
  contar(): Promise<Record<EstadoOperacion, number>>
  /** Avisa cada vez que la cola cambia. Devuelve cómo desuscribirse. */
  observar(alCambiar: () => void): () => void
}

export type ResultadoEnvio =
  | { tipo: 'aplicada'; version: number }
  | { tipo: 'ya_aplicada'; version: number }
  | { tipo: 'conflicto'; versionRemota: number; remoto: unknown }
  | { tipo: 'error'; reintentable: boolean; mensaje: string }

export interface TransporteRemoto {
  enviar(op: OperacionPendiente): Promise<ResultadoEnvio>
}

export interface Conectividad {
  enLinea(): boolean
  observar(alCambiar: (enLinea: boolean) => void): () => void
}

export interface ResultadoSincronizacion {
  enviadas: number
  conflictos: number
  errores: number
}

export interface Sincronizador {
  /** Intenta enviar lo pendiente. Nunca corre dos veces a la vez. */
  sincronizar(): Promise<ResultadoSincronizacion>
  /** Al abrir la app: lo que quedó «enviando» vuelve a «pendiente». */
  recuperar(): Promise<void>
}
