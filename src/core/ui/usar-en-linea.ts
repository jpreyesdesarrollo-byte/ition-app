import * as React from 'react'

function suscribir(alCambiar: () => void) {
  window.addEventListener('online', alCambiar)
  window.addEventListener('offline', alCambiar)
  return () => {
    window.removeEventListener('online', alCambiar)
    window.removeEventListener('offline', alCambiar)
  }
}

/** Si el dispositivo tiene red, según el navegador. */
export function useEnLinea(): boolean {
  return React.useSyncExternalStore(
    suscribir,
    () => navigator.onLine,
    () => true,
  )
}
