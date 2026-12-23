/** Las rutas que se ven con la barra de abajo (las del layout). */
export function dentroDeLaBarra(pathname: string): boolean {
  return pathname === '/cliente' || /^\/cliente\/(entrenamientos|progreso|acceso|perfil)(\/|$)/.test(pathname)
}

/** Las pestañas de la barra (y Ejercicios, la otra pestaña de Entrenar): entre ellas, un fundido. */
export function esPestana(pathname: string): boolean {
  return ['/cliente', '/cliente/entrenamientos', '/cliente/entrenamientos/ejercicios', '/cliente/progreso', '/cliente/acceso', '/cliente/perfil'].includes(pathname)
}
