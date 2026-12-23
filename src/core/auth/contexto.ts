import * as React from 'react'

/**
 * Sesión de la app. Dos orígenes posibles, siempre explícitos:
 * - demo: una sesión ficticia que entrega la app (sin red, sin base).
 * - supabase: sesión persistente por dispositivo. El socio entra con su mail y
 *   un código de 6 números; el rol «cliente» sale de que la base vincule la
 *   cuenta con su ficha (vincular_mi_socio), nunca de datos que el usuario edite.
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
  /** Mail de la cuenta (solo con la base real). */
  email?: string | null
  /** Sin ficha vinculada: por qué (no_encontrado, varios, equipo, sin_mail, sin_conexion). */
  motivoSinFicha?: string | null
}

export interface ContextoSesion {
  sesion: Sesion | null
  cargando: boolean
  /** Manda al mail un código de 6 números para entrar (crea la cuenta si es la primera vez). */
  pedirCodigo: (email: string) => Promise<{ error: string | null }>
  verificarCodigo: (email: string, codigo: string) => Promise<{ error: string | null }>
  salir: () => Promise<void>
}

export const ContextoSesionReact = React.createContext<ContextoSesion | null>(null)

export function useSesion(): ContextoSesion {
  const ctx = React.useContext(ContextoSesionReact)
  if (!ctx) throw new Error('useSesion tiene que usarse dentro de SesionProvider.')
  return ctx
}
