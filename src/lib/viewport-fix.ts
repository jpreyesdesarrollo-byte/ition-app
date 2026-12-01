// Reutilizado de automatia-app (src/lib/viewport-fix.ts), revisado: no depende de nada del proyecto.
/**
 * Arreglo del viewport "corrido" en iOS (Safari y PWA standalone).
 *
 * Bug conocido de WebKit: al abrir el teclado, iOS "panea" el visual viewport
 * para mostrar el input; al cerrarlo, a veces NO lo restaura y toda la app
 * queda desplazada hacia arriba — la tab bar se ve levantada con un hueco
 * abajo — hasta que el usuario vuelve a tocar/scrollear.
 *
 * Remedio estándar: re-anclar el scroll de la ventana a (0,0) cuando el
 * teclado se va (blur de un campo) y cuando el visual viewport recupera
 * altura. El documento en sí nunca debería scrollear (la cáscara de la app
 * es fixed), así que esto no pisa ningún scroll legítimo.
 */
export function initViewportFix() {
  const reset = () => {
    // 1) Re-anclar el scroll de la ventana (el documento nunca debería
    //    scrollear: la cáscara de la app es fixed).
    if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
      window.scrollTo(0, 0)
    }
    // 2) Empujón de reflow: WebKit a veces deja el webview "corto" (la app
    //    entera termina antes del borde y queda una franja en blanco abajo).
    //    Cambiar y restaurar min-height fuerza el recálculo de la altura.
    const de = document.documentElement
    de.style.minHeight = '100.1vh'
    requestAnimationFrame(() => {
      de.style.minHeight = ''
    })
  }

  // Al salir de un campo de texto (teclado se cierra), re-anclar.
  document.addEventListener('focusout', () => {
    setTimeout(reset, 80)
  })

  // Cuando el visual viewport recupera altura (teclado cerrado) u offset
  // vertical residual, re-anclar.
  const vv = window.visualViewport
  if (vv) {
    let ultimaAltura = vv.height
    vv.addEventListener('resize', () => {
      if (vv.height > ultimaAltura) setTimeout(reset, 80)
      ultimaAltura = vv.height
    })
  }

  // Otros dos momentos en los que iOS deja el viewport mal:
  // volver del background y rotar el dispositivo.
  window.addEventListener('pageshow', () => setTimeout(reset, 80))
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) setTimeout(reset, 80)
  })
  window.addEventListener('orientationchange', () => setTimeout(reset, 250))
}
