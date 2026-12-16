import * as React from 'react'
import { avisarFinDescanso, barraDeEstado, brilloAlMaximo, cancelarAvisoDescanso, pantallaPrendida, pedirPermisoAvisos } from './nativo'

/**
 * El aviso del fin del descanso: se pide el permiso cuando empieza (la pregunta se ve en pantalla)
 * y la notificación se programa solo si la app queda de fondo; al volver, al terminar o al salir,
 * se cancela. Con la app abierta avisa la vibración de la tarjeta del descanso.
 */
export function useAvisoDescanso({ terminaEn, pausado, texto }: { terminaEn: string | null; pausado: boolean; texto: string }) {
  const activo = !!terminaEn && !pausado
  const textoRef = React.useRef(texto)
  React.useEffect(() => {
    textoRef.current = texto
  }, [texto])

  React.useEffect(() => {
    if (activo) void pedirPermisoAvisos()
  }, [activo])

  React.useEffect(() => {
    if (!activo || !terminaEn) {
      void cancelarAvisoDescanso()
      return
    }
    const alCambiar = () => {
      if (document.visibilityState === 'hidden') void avisarFinDescanso(new Date(terminaEn), textoRef.current)
      else void cancelarAvisoDescanso()
    }
    document.addEventListener('visibilitychange', alCambiar)
    return () => {
      document.removeEventListener('visibilitychange', alCambiar)
      void cancelarAvisoDescanso()
    }
  }, [activo, terminaEn])
}

/** Mientras `activo`, el celular no se bloquea. */
export function usePantallaPrendida(activo: boolean) {
  React.useEffect(() => {
    if (!activo) return
    void pantallaPrendida(true)
    return () => void pantallaPrendida(false)
  }, [activo])
}

/** En la pantalla del QR: brillo al máximo, y al salir vuelve al de antes. */
export function useBrilloAlMaximo() {
  React.useEffect(() => {
    let devolver: (() => Promise<void>) | null = null
    let salio = false
    void brilloAlMaximo().then((fn) => {
      if (salio) void fn()
      else devolver = fn
    })
    return () => {
      salio = true
      if (devolver) void devolver()
    }
  }, [])
}

/** Pantallas que arrancan con foto o azul arriba: hora y batería en blanco; al salir, en negro. */
export function useBarraDeEstado(letra: 'clara' | 'oscura') {
  React.useEffect(() => {
    void barraDeEstado(letra)
    return () => void barraDeEstado('oscura')
  }, [letra])
}
