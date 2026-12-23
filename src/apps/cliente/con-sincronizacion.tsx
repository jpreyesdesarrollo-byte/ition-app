import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Outlet, useLocation } from 'react-router'
import { PantallaAnimada } from '@/core/tacto/pantalla-animada'
import { dentroDeLaBarra } from './pestanas'
import { useSesion } from '@/core/auth/contexto'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { useRepositorios } from '@/features/repositorios'
import { sincronizarSesiones } from '@/features/sesiones/sincronizar'

/**
 * Envuelve las pantallas del socio y sube a la base lo entrenado en el
 * celular: al abrir la app, al cambiar de pantalla (por ejemplo, al llegar al
 * resumen), al volver a tener conexión y cada dos minutos. En la demo no hace
 * nada: lo entrenado queda en el dispositivo.
 */
export default function ConSincronizacion() {
  const { sesion } = useSesion()
  const { sesiones, sesionesLocales } = useRepositorios()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const clienteId = cliente.data?.id
  const queryClient = useQueryClient()
  const { pathname } = useLocation()
  const enCurso = React.useRef(false)

  const sincronizar = React.useCallback(async () => {
    const subir = sesiones.subir
    if (!subir || !clienteId || enCurso.current || !navigator.onLine) return
    enCurso.current = true
    try {
      const r = await sincronizarSesiones(sesionesLocales, clienteId, (d) => subir(d))
      if (r.subidas) void queryClient.invalidateQueries({ queryKey: ['sesiones'] })
    } catch {
      // Sin base o sin almacén: se reintenta en la próxima vuelta.
    } finally {
      enCurso.current = false
    }
  }, [sesiones, sesionesLocales, clienteId, queryClient])

  React.useEffect(() => {
    void sincronizar()
  }, [sincronizar, pathname])

  React.useEffect(() => {
    const alVolver = () => document.visibilityState === 'visible' && void sincronizar()
    const alConectar = () => void sincronizar()
    window.addEventListener('online', alConectar)
    document.addEventListener('visibilitychange', alVolver)
    const id = window.setInterval(() => void sincronizar(), 120_000)
    return () => {
      window.removeEventListener('online', alConectar)
      document.removeEventListener('visibilitychange', alVolver)
      window.clearInterval(id)
    }
  }, [sincronizar])

  // Las pantallas de una tarea entran desde la derecha; las de la barra animan adentro del layout
  // (así la barra no se vuelve a montar).
  if (dentroDeLaBarra(pathname)) return <Outlet />
  return (
    <PantallaAnimada clave={pathname} aPestana={false}>
      <Outlet />
    </PantallaAnimada>
  )
}
