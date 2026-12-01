import * as React from 'react'

/**
 * Sesión de la app. Dos orígenes posibles, siempre explícitos:
 * - demo: una sesión ficticia que entrega la app (sin red, sin base).
 * - supabase: sesión persistente por dispositivo, con el rol leído de la
 *   tabla `perfiles` (nunca de datos que el usuario pueda editar).
 *
 * Patrones tomados de automatia-app: la sesión sobrevive al cierre, un
 * refresh de token no vuelve a leer el perfil, y si el perfil no se puede
 * leer al volver sin conexión se reintenta y se conserva lo que había.
 */
export interface Sesion {
  usuarioId: string
  nombre: string
  /** Foto de perfil lista para mostrar (URL), o null. */
  foto: string | null
  rol: string | null
  demo: boolean
}

export interface ContextoSesion {
  sesion: Sesion | null
  cargando: boolean
  ingresar: (email: string, clave: string) => Promise<{ error: string | null }>
  salir: () => Promise<void>
}

export const ContextoSesionReact = React.createContext<ContextoSesion | null>(null)

export function useSesion(): ContextoSesion {
  const ctx = React.useContext(ContextoSesionReact)
  if (!ctx) throw new Error('useSesion tiene que usarse dentro de SesionProvider.')
  return ctx
}
