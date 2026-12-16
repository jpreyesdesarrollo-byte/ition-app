import { expect, test } from '@playwright/test'

// Piel nueva (03/12/2026): el mismo estilo que el panel de ITION.
const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
test.describe('Piel nueva', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, 'en el celular')

  test('fondo en tono, título en Jost, botón blanco sobre la foto y barra flotante de la marca', async ({ page }) => {
    await page.goto('/cliente')
    const fondo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(fondo).toBe('rgb(242, 247, 248)')

    const titulo = page.locator('main h1').first()
    await expect(titulo).toBeVisible()
    expect(await titulo.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Jost/)

    // Inicio F2: sobre la foto, el principal es la pastilla blanca (el secundario va de vidrio).
    const verRutina = page.locator('section[aria-labelledby="titulo-portada"]').getByRole('button', { name: 'Empezar' })
    await expect(verRutina).toBeVisible()
    expect(await verRutina.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)')
    expect(parseFloat(await verRutina.evaluate((e) => getComputedStyle(e).borderTopLeftRadius))).toBeGreaterThanOrEqual(20)

    const barra = page.getByRole('navigation', { name: 'Navegación principal' })
    const caja = await barra.evaluate((e) => {
      const r = e.getBoundingClientRect()
      const cs = getComputedStyle(e)
      return { fondo: cs.backgroundColor, radio: parseFloat(cs.borderTopLeftRadius), izq: r.left, der: innerWidth - r.right }
    })
    expect(caja.fondo).toBe('rgb(7, 86, 109)')
    expect(caja.radio).toBeGreaterThanOrEqual(20)
    expect(Math.abs(caja.izq - 14)).toBeLessThanOrEqual(1)
    expect(Math.abs(caja.der - 14)).toBeLessThanOrEqual(1)
  })

  test('el detalle y el entrenamiento no llevan la barra', async ({ page }) => {
    await page.goto(`/cliente/rutina/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await page.goto(`/cliente/entrenar/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`)
    await expect(page.getByRole('progressbar', { name: 'Series completadas' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
  })

  test('en Progreso lo último queda por encima de la barra', async ({ page }) => {
    await page.goto('/cliente/progreso')
    await expect(page.locator('main h1').first()).toBeVisible()
    await page.waitForTimeout(500)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(300)
    const tapado = await page.evaluate(() => {
      const hojas = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && e.getBoundingClientRect().height > 0)
      const ultimo = hojas.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a))
      const barra = document.querySelector('nav[aria-label="Navegación principal"]')!
      return ultimo.getBoundingClientRect().bottom - barra.getBoundingClientRect().top
    })
    expect(tapado).toBeLessThanOrEqual(0)
  })
})
