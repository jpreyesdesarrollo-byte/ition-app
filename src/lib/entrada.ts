/**
 * Al abrir la app se empieza en Inicio. El ícono del celular guarda la dirección que estaba
 * abierta al agregarlo (con las rutas en el «#», también la pestaña): si quedó en Progreso,
 * cada vez abría ahí. Las pestañas de la barra vuelven a Inicio; las pantallas de una tarea
 * (entrenamiento en curso, resumen) quedan como están.
 */
const PESTANAS = /^\/cliente\/(progreso|entrenamientos|acceso|perfil)(\/|\?|$)/

export function rutaDeEntrada(ruta: string): string | null {
  return PESTANAS.test(ruta) ? '/cliente' : null
}

/** Una vez por sesión del navegador: después, recargar deja la pantalla donde estaba. */
export function corregirEntrada() {
  try {
    if (import.meta.env.VITE_RUTEO !== 'hash' || navigator.webdriver) return
    if (sessionStorage.getItem('ition-entrada')) return
    sessionStorage.setItem('ition-entrada', '1')
    const nueva = rutaDeEntrada(window.location.hash.replace(/^#/, ''))
    if (nueva) history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${nueva}`)
  } catch {
    /* sin almacenamiento: se abre donde diga la dirección */
  }
}
