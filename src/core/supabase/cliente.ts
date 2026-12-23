import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { resultadoConfig } from '@/core/config/entorno'

/**
 * Cliente de Supabase, preparado para la conexión futura.
 *
 * Solo existe en modo supabase y con una configuración válida: no hay
 * proyecto «de repuesto» al que caer. Cualquier otro caso lanza error.
 * Sesión persistente por dispositivo (patrón de automatia-app).
 */
let cliente: SupabaseClient | null = null

export function obtenerSupabase(): SupabaseClient {
  if (!resultadoConfig.ok || resultadoConfig.config.modo !== 'supabase') {
    throw new Error('Supabase no está configurado: la app corre en modo demostración o con configuración inválida.')
  }
  if (!cliente) {
    const { url, clavePublica, projectRef } = resultadoConfig.config.supabase
    cliente = createClient(url, clavePublica, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // Clave propia por proyecto: nunca comparte la sesión con otra app de AutomatIA.
        storageKey: `ition.auth.${projectRef}`,
      },
    })
  }
  return cliente
}

export type { Session, SupabaseClient, User } from '@supabase/supabase-js'
