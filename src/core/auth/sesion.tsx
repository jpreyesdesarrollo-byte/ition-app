import * as React from 'react'
import { resultadoConfig } from '@/core/config/entorno'
import { EstadoCarga } from '@/core/ui/estados'
import { ContextoSesionReact, type ContextoSesion, type Sesion } from './contexto'

const SesionSupabase = React.lazy(() => import('./sesion-supabase'))

interface Props {
  children: React.ReactNode
  /** Sesión a usar en modo demostración. */
  sesionDemo: Omit<Sesion, 'demo'>
}

export function SesionProvider({ children, sesionDemo }: Props) {
  const modo = resultadoConfig.ok ? resultadoConfig.config.modo : null
  if (modo === 'supabase') {
    return (
      <React.Suspense fallback={<div className="mx-auto max-w-md px-6 pt-16"><EstadoCarga etiqueta="Recuperando tu sesión" /></div>}>
        <SesionSupabase>{children}</SesionSupabase>
      </React.Suspense>
    )
  }
  return <SesionDemo sesion={sesionDemo}>{children}</SesionDemo>
}

function SesionDemo({ children, sesion }: { children: React.ReactNode; sesion: Omit<Sesion, 'demo'> }) {
  const valor = React.useMemo<ContextoSesion>(
    () => ({
      sesion: { ...sesion, demo: true },
      cargando: false,
      pedirCodigo: async () => ({ error: 'En modo demostración no se ingresa con usuario.' }),
      verificarCodigo: async () => ({ error: 'En modo demostración no se ingresa con usuario.' }),
      salir: async () => {},
    }),
    [sesion],
  )
  return <ContextoSesionReact.Provider value={valor}>{children}</ContextoSesionReact.Provider>
}

