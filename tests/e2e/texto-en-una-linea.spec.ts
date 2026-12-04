import { expect, test, type Page } from '@playwright/test'

/**
 * Regla de diseño: el texto de botones, enlaces, pestañas y etiquetas cortas
 * nunca se parte en dos líneas. Se mira en el celular más angosto que
 * soportamos (320 px), en uno común (360 px) y en el de referencia (390 px).
 * Excepción: el título de una tarjeta con foto (`data-varias-lineas`), que
 * por diseño va en hasta dos renglones.
 */
const PANTALLAS = [
  '/cliente',
  '/cliente/entrenamientos',
  '/cliente/rutina/demo-asignacion-fuerza/demo-dia-superior',
  '/cliente/entrenar/demo-asignacion-fuerza/demo-dia-superior',
  '/cliente/acceso',
  '/cliente/progreso',
  '/cliente/perfil',
  '/cliente/sueltos',
  '/cliente/rutina/suelto:suelto-cardio-30/suelto-cardio-30-d1',
  '/cliente/entrenamientos/ejercicios',
  '/cliente/entrenamientos/ejercicios?q=biceps',
  '/cliente/ejercicio/curl-de-biceps-con-mancuernas',
  '/cliente/ejercicio/sentadilla-goblet',
]

/** El socio sin profe: elige un plan (demo con `ition.demo.escenario = sin-rutina`). */
const PANTALLAS_SIN_RUTINA = ['/cliente', '/cliente/elegir-plan', '/cliente/elegir-plan?dias=3', '/cliente/elegir-plan?dias=3&plan=plan-3-empuje-tiron-piernas']

/** Devuelve el texto de cada control cuyo contenido ocupa más de una línea. */
async function controlesEnDosLineas(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const partidos: string[] = []
    const controles = document.querySelectorAll<HTMLElement>('button, a, [role="tab"], [data-una-linea]')
    for (const el of controles) {
      if (!el.offsetParent) continue
      // Cada texto se mide por separado: un ícono arriba de su etiqueta, o un
      // título con su bajada, no cuentan como texto partido.
      const caminante = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let nodo = caminante.nextNode(); nodo; nodo = caminante.nextNode()) {
        const t = nodo.textContent?.trim()
        if (!t) continue
        // El título de una tarjeta con foto puede ir en dos renglones (lienzo R3, M3, F1).
        if (nodo.parentElement?.closest('[data-varias-lineas]')) continue
        const r = document.createRange()
        r.selectNodeContents(nodo)
        const rects = [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0)
        const tops = rects.map((x) => x.top).sort((a, b) => a - b)
        const alto = rects[0]?.height ?? 0
        const salto = tops.some((top, i) => i > 0 && top - (tops[i - 1] ?? top) > alto / 2)
        if (salto) partidos.push(t)
      }
    }
    return partidos
  })
}

for (const ancho of [320, 360, 390]) {
  test(`a ${ancho} px ningún botón ni pestaña parte su texto en dos líneas`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'Se revisa en el celular')
    await page.setViewportSize({ width: ancho, height: 844 })
    const encontrados: string[] = []
    for (const ruta of PANTALLAS) {
      const hoy = new Date().toISOString().slice(0, 10)
      await page.goto(ruta.includes('/entrenar/') ? `${ruta}?fecha=${hoy}` : ruta)
      await page.waitForLoadState('networkidle')
      for (const t of await controlesEnDosLineas(page)) encontrados.push(`${ruta}: ${t}`)
    }
    expect(encontrados).toEqual([])
  })

  test(`a ${ancho} px tampoco se parte el texto en la elección de planes`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'Se revisa en el celular')
    await page.addInitScript(() => window.localStorage.setItem('ition.demo.escenario', 'sin-rutina'))
    await page.setViewportSize({ width: ancho, height: 844 })
    const encontrados: string[] = []
    for (const ruta of PANTALLAS_SIN_RUTINA) {
      await page.goto(ruta)
      await page.waitForLoadState('networkidle')
      for (const t of await controlesEnDosLineas(page)) encontrados.push(`${ruta}: ${t}`)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${ruta} sin scroll de costado`).toBe(true)
    }
    expect(encontrados).toEqual([])
  })
}
