/**
 * Configuración de la app, leída UNA vez de las variables de entorno.
 *
 * Reglas de seguridad:
 * - El modo es obligatorio y explícito: no hay valor por defecto.
 * - En modo supabase, la URL tiene que corresponder al PROJECT_REF declarado.
 *   Así, un .env copiado de otro proyecto de AutomatIA no conecta la app a una
 *   base ajena por accidente.
 * - Solo se aceptan claves publicables. Una service_role o una sb_secret_
 *   en el frontend frena el arranque.
 */
export type ConfigApp =
  | { modo: 'demo' }
  | { modo: 'supabase'; supabase: { url: string; projectRef: string; clavePublica: string } }

export type ResultadoConfig = { ok: true; config: ConfigApp } | { ok: false; problemas: string[] }

const HOSTS_LOCALES = new Set(['127.0.0.1', 'localhost'])

/** Lee el rol de una clave JWT clásica sin validarla (solo para rechazar service_role). */
function rolDeJwt(clave: string): string | null {
  const partes = clave.split('.')
  if (partes.length !== 3 || !partes[1]) return null
  try {
    const json = atob(partes[1].replace(/-/g, '+').replace(/_/g, '/'))
    const datos: unknown = JSON.parse(json)
    if (datos && typeof datos === 'object' && 'role' in datos && typeof datos.role === 'string') return datos.role
    return null
  } catch {
    return null
  }
}

export function leerConfig(env: Record<string, string | boolean | undefined>): ResultadoConfig {
  // Validación a mano (sin zod): este módulo va en el arranque y tiene que pesar poco.
  const modo = vacioAIndefinido(env.VITE_APP_MODO)
  if (modo !== 'demo' && modo !== 'supabase') {
    return { ok: false, problemas: ['Falta VITE_APP_MODO (demo o supabase). La app no elige un modo por su cuenta.'] }
  }
  if (modo === 'demo') return { ok: true, config: { modo: 'demo' } }

  const problemas: string[] = []
  const url = vacioAIndefinido(env.VITE_SUPABASE_URL)
  const ref = vacioAIndefinido(env.VITE_SUPABASE_PROJECT_REF)
  const clave = vacioAIndefinido(env.VITE_SUPABASE_PUBLISHABLE_KEY)

  if (!url) problemas.push('Falta VITE_SUPABASE_URL.')
  if (!ref) problemas.push('Falta VITE_SUPABASE_PROJECT_REF.')
  if (!clave) problemas.push('Falta VITE_SUPABASE_PUBLISHABLE_KEY.')

  if (url && ref) {
    let host = ''
    try {
      host = new URL(url).hostname
    } catch {
      problemas.push('VITE_SUPABASE_URL no es una dirección válida.')
    }
    if (host) {
      const esLocal = HOSTS_LOCALES.has(host)
      if (esLocal && ref !== 'local') {
        problemas.push('La URL es de Supabase local: VITE_SUPABASE_PROJECT_REF tiene que ser «local».')
      } else if (!esLocal && host !== `${ref}.supabase.co`) {
        problemas.push(`La URL (${host}) no corresponde al proyecto declarado (${ref}). No se conecta por seguridad.`)
      }
    }
  }

  if (clave) {
    if (clave.startsWith('sb_secret_') || rolDeJwt(clave) === 'service_role') {
      problemas.push('La clave es privilegiada (service_role / sb_secret_). En el frontend va solo la clave publicable.')
    }
  }

  if (problemas.length || !url || !ref || !clave) return { ok: false, problemas }
  return { ok: true, config: { modo: 'supabase', supabase: { url, projectRef: ref, clavePublica: clave } } }
}

function vacioAIndefinido(v: string | boolean | undefined): string | undefined {
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  return t === '' ? undefined : t
}

/** Configuración de esta ejecución. */
export const resultadoConfig: ResultadoConfig = leerConfig(import.meta.env)
