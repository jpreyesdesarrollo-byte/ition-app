import type { Id } from '@/domain/modelos'
import { recurso } from '@/lib/recursos'

/**
 * Fotos de demostración de la biblioteca híbrida, vinculadas por id de
 * movimiento (nunca por el nombre visible). Viven en
 * `public/images/hibrido/<archivo>.webp` y `-720.webp`, 16:9 (1672×941).
 *
 * Para reemplazar una foto: se deja el archivo nuevo con el mismo nombre y
 * se cambia su `estado` acá. Ningún componente ni dato guardado cambia.
 *
 * Estados:
 * - `lista`: foto individual aprobada para usar.
 * - `revisar_recurso` (needs_asset_review): recorte provisional de una
 *   composición, de menor calidad. Se muestra con el aviso; no es definitiva.
 * - `fase_parcial`: muestra una sola fase del movimiento y no alcanza para
 *   enseñar la técnica completa.
 */
export type EstadoFoto = 'lista' | 'revisar_recurso' | 'fase_parcial'

export interface FotoMovimiento {
  src: string
  src720: string
  ancho: number
  alto: number
  estado: EstadoFoto
  /** Encuadre si se recorta (object-position). */
  encuadre?: string
}

const foto = (archivo: string, estado: EstadoFoto, encuadre?: string): FotoMovimiento => ({
  src: recurso(`/images/hibrido/${archivo}.webp`),
  src720: recurso(`/images/hibrido/${archivo}-720.webp`),
  ancho: 1672,
  alto: 941,
  estado,
  ...(encuadre ? { encuadre } : {}),
})

export const FOTOS_HIBRIDAS: Partial<Record<Id, FotoMovimiento>> = {
  'hx-carrera': foto('carrera', 'lista'),
  'hx-skierg': foto('skierg', 'lista'),
  'hx-sled-push': foto('sled-push', 'lista'),
  'hx-sled-pull': foto('sled-pull', 'lista'),
  'hx-burpee-broad-jump': foto('burpee-broad-jump', 'fase_parcial'),
  'hx-remo': foto('remo-ergometro', 'lista'),
  'hx-farmers-carry': foto('farmers-carry', 'revisar_recurso'),
  'hx-sandbag-lunges': foto('sandbag-lunges', 'revisar_recurso'),
  'hx-wall-balls': foto('wall-balls', 'revisar_recurso'),
}

export const AVISO_FOTO: Record<EstadoFoto, string | null> = {
  lista: null,
  revisar_recurso: 'Foto provisional: recorte de una composición, pendiente de reemplazo.',
  fase_parcial: 'La foto muestra solo la fase de salto; la técnica completa necesita el video.',
}

export function fotoDeMovimiento(movimientoId: Id): FotoMovimiento | null {
  return FOTOS_HIBRIDAS[movimientoId] ?? null
}
