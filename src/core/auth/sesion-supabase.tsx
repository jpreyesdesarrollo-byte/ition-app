import * as React from 'react'
import { obtenerSupabase, type Session } from '@/core/supabase/cliente'
import { ContextoSesionReact, type ContextoSesion, type Sesion } from './contexto'
import { textoErrorCodigo } from './textos-ingreso'

interface Vinculo {
  vinculado: boolean
  motivo?: string
}

/**
 * La primera vez vincula la cuenta con la ficha del socio por el mail
 * (vincular_mi_socio, 0051 del panel); después trae su nombre de mi_app().
 * Con algunos reintentos: al volver a la app puede faltar la conexión.
 */
async function leerSocio(): Promise<{ nombre: string | null; rol: string | null; motivo: string | null }> {
  const supabase = obtenerSupabase()
  for (let intento = 0; ; intento++) {
    try {
      const v = await supabase.rpc('vincular_mi_socio')
      if (v.error) throw v.error
      const vinculo = v.data as Vinculo
      if (!vinculo.vinculado) return { nombre: null, rol: null, motivo: vinculo.motivo ?? 'no_encontrado' }
      const mi = await supabase.rpc('mi_app')
      if (mi.error) throw mi.error
      const socio = (mi.data as { socio?: { nombre?: string; apellido?: string | null } }).socio
      const nombre = [socio?.nombre, socio?.apellido].filter(Boolean).join(' ').trim()
      return { nombre: nombre || null, rol: 'cliente', motivo: null }
    } catch (e) {
      if (intento >= 2) throw e
      await new Promise((ok) => setTimeout(ok, 1500 * (intento + 1)))
    }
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
      const email = s.user.email ?? null
      try {
        const socio = await leerSocio()
        if (!activo) return
        setSesion({ usuarioId: s.user.id, nombre: socio.nombre ?? email ?? '', foto: null, rol: socio.rol, demo: false, email, motivoSinFicha: socio.motivo })
      } catch {
        // Sin conexión al volver: si es la misma persona, se mantiene lo que había.
        if (!mismo && activo) {
          setSesion({ usuarioId: s.user.id, nombre: email ?? '', foto: null, rol: null, demo: false, email, motivoSinFicha: 'sin_conexion' })
        }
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
      pedirCodigo: async (email) => {
        const { error } = await obtenerSupabase().auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } })
        return { error: textoErrorCodigo(error, 'pedir') }
      },
      verificarCodigo: async (email, codigo) => {
        const { error } = await obtenerSupabase().auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo, type: 'email' })
        return { error: textoErrorCodigo(error, 'verificar') }
      },
      salir: async () => {
        await obtenerSupabase().auth.signOut()
      },
    }),
    [sesion, cargando],
  )
  return <ContextoSesionReact.Provider value={valor}>{children}</ContextoSesionReact.Provider>
}
