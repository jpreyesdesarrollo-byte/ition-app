/**
 * Abre una ruta de la app recargándola entera (no solo cambiando de
 * pantalla). Lo usa la demostración para cambiar de perfil de ejemplo:
 * el perfil se decide al cargar la app.
 */
export function recargarEn(ruta: string): void {
  const hash = import.meta.env.VITE_RUTEO === 'hash'
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  if (hash) {
    window.location.hash = ruta
    window.location.reload()
  } else window.location.assign(`${base}${ruta}`)
}
