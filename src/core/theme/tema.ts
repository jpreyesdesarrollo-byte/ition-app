import * as React from 'react'

/**
 * Apariencia: claro (por defecto), oscuro o según el sistema. Se guarda en el
 * navegador y se aplica como `data-tema` en <html>. El script de index.html
 * hace lo mismo antes de pintar, para que no haya destello.
 * (Patrón de automatia-app, src/lib/tema.ts, adaptado: acá el claro es el principal.)
 */
export type Tema = 'claro' | 'oscuro' | 'sistema'

export const TEMAS: readonly Tema[] = ['claro', 'oscuro', 'sistema']

const CLAVE = 'ition.tema'
const EVENTO = 'pt:tema'
const COLOR_BARRA = { claro: '#ffffff', oscuro: '#0e0e0e' } as const

export function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE)
    return t === 'oscuro' || t === 'sistema' ? t : 'claro'
  } catch {
    return 'claro'
  }
}

const sistemaOscuro = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches

export function temaEfectivo(t: Tema): 'claro' | 'oscuro' {
  return t === 'oscuro' || (t === 'sistema' && sistemaOscuro()) ? 'oscuro' : 'claro'
}

export function aplicarTema(t: Tema) {
  const efectivo = temaEfectivo(t)
  document.documentElement.dataset.tema = efectivo
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR_BARRA[efectivo])
}

function suscribir(alCambiar: () => void) {
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
  const delSistema = () => {
    if (leerTema() === 'sistema') aplicarTema('sistema')
    alCambiar()
  }
  window.addEventListener(EVENTO, alCambiar)
  window.addEventListener('storage', alCambiar)
  mq?.addEventListener('change', delSistema)
  return () => {
    window.removeEventListener(EVENTO, alCambiar)
    window.removeEventListener('storage', alCambiar)
    mq?.removeEventListener('change', delSistema)
  }
}

/** Tema elegido y cómo cambiarlo. Con «Sistema», sigue al dispositivo mientras la app está abierta. */
export function useTema(): [Tema, (t: Tema) => void] {
  const tema = React.useSyncExternalStore(suscribir, leerTema, () => 'claro' as Tema)
  const cambiar = React.useCallback((t: Tema) => {
    try {
      localStorage.setItem(CLAVE, t)
    } catch {
      // Sin almacenamiento: dura hasta recargar.
    }
    aplicarTema(t)
    window.dispatchEvent(new Event(EVENTO))
  }, [])
  return [tema, cambiar]
}

/** Al arrancar: aplica el tema guardado y, con «Sistema», sigue los cambios del dispositivo. */
export function iniciarTema() {
  aplicarTema(leerTema())
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (leerTema() === 'sistema') aplicarTema('sistema')
  })
}
