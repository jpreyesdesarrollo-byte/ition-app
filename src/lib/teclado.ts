import * as React from 'react'
import { Capacitor } from '@capacitor/core'

/**
 * Cuánto lugar tapa el teclado abajo, en px. Junta dos fuentes porque cada una
 * falla en algún lado: la vista visible del navegador (visualViewport) y la altura
 * que avisa el plugin del teclado en el iPhone. Si el iPhone ya achicó la pantalla
 * (la ventana mide menos que al empezar), eso no se cuenta dos veces.
 */
export function espacioDelTeclado(m: { base: number; alto: number; vista: { alto: number; arriba: number } | null; plugin: number }): number {
  const porVista = m.vista ? Math.max(0, m.alto - m.vista.alto - m.vista.arriba) : 0
  const yaAchico = Math.max(0, m.base - m.alto)
  const porPlugin = Math.max(0, m.plugin - yaAchico)
  return Math.round(Math.max(porVista, porPlugin))
}

/**
 * Para pantallas con el formulario abajo (el ingreso): devuelve el espacio del teclado
 * para dejarlo libre debajo del contenido, y lleva el campo enfocado a la vista.
 */
export function useEspacioTeclado(): number {
  const [espacio, setEspacio] = React.useState(0)
  React.useEffect(() => {
    const base = window.innerHeight
    let plugin = 0
    const calcular = () => {
      const vv = window.visualViewport
      setEspacio(espacioDelTeclado({ base, alto: window.innerHeight, vista: vv ? { alto: vv.height, arriba: vv.offsetTop } : null, plugin }))
    }
    const vv = window.visualViewport
    vv?.addEventListener('resize', calcular)
    window.addEventListener('resize', calcular)
    const quitar: (() => void)[] = []
    if (Capacitor.isNativePlatform()) {
      void import('@capacitor/keyboard')
        .then(async ({ Keyboard }) => {
          const a = await Keyboard.addListener('keyboardWillShow', (info) => {
            plugin = info.keyboardHeight
            calcular()
          })
          const b = await Keyboard.addListener('keyboardWillHide', () => {
            plugin = 0
            calcular()
          })
          quitar.push(() => void a.remove(), () => void b.remove())
        })
        .catch(() => {})
    }
    return () => {
      vv?.removeEventListener('resize', calcular)
      window.removeEventListener('resize', calcular)
      quitar.forEach((f) => f())
    }
  }, [])

  // Con el lugar ya libre, el campo enfocado queda a la vista.
  React.useEffect(() => {
    if (espacio <= 0) return
    const id = window.setTimeout(() => {
      const el = document.activeElement
      if (el instanceof HTMLElement && el.matches('input, textarea')) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 60)
    return () => window.clearTimeout(id)
  }, [espacio])
  return espacio
}
