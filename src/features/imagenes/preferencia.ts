import * as React from 'react'
import { useSesion } from '@/core/auth/contexto'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { fotoDeCategoria, fotoDeEjercicio, VARIANTES, type FotoEntrenamiento, type VarianteFoto } from './biblioteca'

/**
 * Preferencia visual de fotos, por persona y por dispositivo.
 *
 * - Sin elección, es «neutra»: no se deduce nada de la persona.
 * - Es un ajuste de interfaz, no un dato de entrenamiento: alcanza con el
 *   almacenamiento del navegador. Cuando exista Supabase puede pasar al perfil.
 */
const POR_DEFECTO: VarianteFoto = 'neutra'
const EVENTO = 'pt:preferencia-fotos'

const clave = (usuarioId: string) => `ition.preferencia-fotos.${usuarioId}`

/** Respaldo en memoria si el navegador no deja guardar (modo privado, permisos). */
const enMemoria = new Map<string, VarianteFoto>()

const valida = (v: unknown): v is VarianteFoto => VARIANTES.includes(v as VarianteFoto)

function leer(usuarioId: string): VarianteFoto {
  try {
    const v = window.localStorage.getItem(clave(usuarioId))
    if (valida(v)) return v
  } catch {
    // sigue con lo que haya en memoria
  }
  return enMemoria.get(usuarioId) ?? POR_DEFECTO
}

function suscribir(alCambiar: () => void) {
  window.addEventListener(EVENTO, alCambiar)
  window.addEventListener('storage', alCambiar)
  return () => {
    window.removeEventListener(EVENTO, alCambiar)
    window.removeEventListener('storage', alCambiar)
  }
}

export function usePreferenciaFotos(): [VarianteFoto, (v: VarianteFoto) => void] {
  const { sesion } = useSesion()
  const usuarioId = sesion?.usuarioId ?? 'anonimo'
  const valor = React.useSyncExternalStore(
    suscribir,
    () => leer(usuarioId),
    () => POR_DEFECTO,
  )
  const cambiar = React.useCallback(
    (v: VarianteFoto) => {
      enMemoria.set(usuarioId, v)
      try {
        window.localStorage.setItem(clave(usuarioId), v)
      } catch {
        // Sin almacenamiento disponible: el cambio dura hasta recargar.
      }
      window.dispatchEvent(new Event(EVENTO))
    },
    [usuarioId],
  )
  return [valor, cambiar]
}

/** La foto de biblioteca para una categoría, según la preferencia de quien usa la app. */
export function useFotoDeCategoria(categoria: CategoriaEntrenamiento | null | undefined): FotoEntrenamiento | null {
  const [preferencia] = usePreferenciaFotos()
  return fotoDeCategoria(categoria, preferencia)
}

/** La foto propia de un ejercicio, según la preferencia; null si no tiene. */
export function useFotoDeEjercicio(claveFoto: string | null | undefined): FotoEntrenamiento | null {
  const [preferencia] = usePreferenciaFotos()
  return fotoDeEjercicio(claveFoto, preferencia)
}
