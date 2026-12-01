import * as React from 'react'

/** Paso «redondo» (1, 2, 2,5, 5 × 10ⁿ) para unas `marcas` divisiones. */
export function pasoRedondo(rango: number, marcas = 4): number {
  if (rango <= 0) return 1
  const bruto = rango / marcas
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const base = bruto / potencia
  const elegido = base <= 1 ? 1 : base <= 2 ? 2 : base <= 2.5 ? 2.5 : base <= 5 ? 5 : 10
  return elegido * potencia
}

/**
 * Dominio con valores redondos que contiene a todos los datos. Con `desdeCero`
 * (barras) siempre arranca en 0.
 */
export function dominioRedondo(min: number, max: number, desdeCero = false, marcas = 4): { min: number; max: number; paso: number; marcas: number[] } {
  let bajo = desdeCero ? 0 : min
  let alto = max
  if (alto === bajo) {
    alto = alto === 0 ? 1 : alto * 1.1
    if (!desdeCero) bajo = bajo * 0.9
  }
  const paso = pasoRedondo(alto - bajo, marcas)
  const ini = desdeCero ? 0 : Math.floor(bajo / paso) * paso
  // Un poco de aire arriba para que el último punto no toque el borde.
  let fin = Math.ceil(alto / paso) * paso
  if (!desdeCero && fin - alto < paso * 0.25) fin += paso
  const lista: number[] = []
  for (let v = ini; v <= fin + paso / 1000; v += paso) lista.push(Math.round(v * 1000) / 1000)
  return { min: ini, max: fin, paso, marcas: lista }
}

/** Ancho del contenedor, en vivo. Sin ResizeObserver (pruebas), un ancho de celular. */
export function useAncho<T extends HTMLElement>(inicial = 340): [React.RefObject<T | null>, number] {
  const ref = React.useRef<T>(null)
  const [ancho, setAncho] = React.useState(inicial)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => el.clientWidth > 0 && setAncho(el.clientWidth)
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, ancho]
}
