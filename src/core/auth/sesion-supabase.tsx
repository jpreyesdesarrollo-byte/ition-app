import * as React from 'react'
import { obtenerSupabase, type Session } from '@/core/supabase/cliente'
import { ContextoSesionReact, type ContextoSesion, type Sesion } from './contexto'

/** Sesión real con Supabase. Se carga aparte: el modo demo no descarga supabase-js. */
async function leerPerfil(usuarioId: string) {
  const supabase = obtenerSupabase()
  for (let intento = 0; ; intento++) {
    const { data, error } = await supabase.from('perfiles').select('nombre, rol').eq('id', usuarioId).maybeSingle()
    if (!error) return data as { nombre: string; rol: string } | null
    if (intento >= 2) throw error
    await new Promise((ok) => setTimeout(ok, 1500 * (intento + 1)))
  }
}

export default function SesionSupabase({ children }: { children: React.ReactNode }) {
  const [sesion, setSesion] = React.useState<Sesion | null>(null)
  const [cargando, setCargando] = React.useState(true)
  const usuarioActual = React.useRef<string | null>(null)

  React.useEffect(() => {
    const supabase = obtenerSupabase()
    let activo = true

    const aplicar = async (s: Session | null) => {
      if (!s) {
        usuarioActual.current = null
        setSesion(null)
        setCargando(false)
        return
      }
      const mismo = usuarioActual.current === s.user.id
      usuarioActual.current = s.user.id
      try {
        const perfil = await leerPerfil(s.user.id)
        if (!activo) return
        // perfiles.foto_path es una ruta de Storage: la URL firmada llega con la etapa de Supabase.
        setSesion({ usuarioId: s.user.id, nombre: perfil?.nombre ?? s.user.email ?? '', foto: null, rol: perfil?.rol ?? null, demo: false })
      } catch {
        // Sin conexión al volver: si es la misma persona, se mantiene lo que había.
        if (!mismo && activo) setSesion({ usuarioId: s.user.id, nombre: s.user.email ?? '', foto: null, rol: null, demo: false })
      } finally {
        if (activo) setCargando(false)
      }
    }

    void supabase.auth.getSession().then(({ data }) => aplicar(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((evento, nueva) => {
      if (evento === 'TOKEN_REFRESHED' && nueva?.user.id === usuarioActual.current) return
      // Fuera del aviso de Supabase: consultar adentro puede trabar la sesión.
      setTimeout(() => void aplicar(nueva), 0)
    })
    return () => {
      activo = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const valor = React.useMemo<ContextoSesion>(
    () => ({
      sesion,
      cargando,
      ingresar: async (email, clave) => {
        const { error } = await obtenerSupabase().auth.signInWithPassword({ email, password: clave })
        return { error: error ? 'No pudimos ingresar con esos datos.' : null }
      },
      salir: async () => {
        await obtenerSupabase().auth.signOut()
      },
    }),
    [sesion, cargando],
  )
  return <ContextoSesionReact.Provider value={valor}>{children}</ContextoSesionReact.Provider>
}

