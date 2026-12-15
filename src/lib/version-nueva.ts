/**
 * Cuando se publica una versión nueva, una app que quedó abierta con la anterior puede ir a buscar
 * una pantalla que ya no está en el servidor (cada versión trae sus archivos con otro nombre).
 * En vez de mostrar el error, se recarga una vez y queda en la versión nueva.
 */
const PATRONES = [
  /Importing a module script failed/i, // Safari
  /Failed to fetch dynamically imported module/i, // Chrome
  /error loading dynamically imported module/i, // Firefox
  /Unable to preload CSS/i, // Vite
]

export function esErrorDeVersionVieja(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return PATRONES.some((p) => p.test(error.message))
}

const LLAVE = 'ition-recarga-version'
/** Si vuelve a fallar enseguida después de recargar, no se recarga otra vez: se muestra el error. */
const ESPERA_MS = 30_000

/** Recarga la app una vez. Devuelve false si ya recargó hace poco (para no entrar en un bucle). */
export function recargarPorVersionNueva(recargar: () => void = () => window.location.reload(), ahora: number = Date.now()): boolean {
  try {
    const anterior = Number(sessionStorage.getItem(LLAVE) ?? 0)
    if (anterior && ahora - anterior < ESPERA_MS) return false
    sessionStorage.setItem(LLAVE, String(ahora))
  } catch {
    /* sin almacenamiento: se recarga igual */
  }
  recargar()
  return true
}
