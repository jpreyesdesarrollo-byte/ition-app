import { expect, test, type Page } from '@playwright/test'

test.describe('Historial (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await page.goto('/cliente/entrenamientos')
    await page.getByRole('button', { name: /Historial/ }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenamientos\/historial$/)
  })
  test.afterEach(() => expect(errores).toEqual([]))

  const filas = (page: Page) => page.getByRole('button', { name: /, completado$/ })

  test('lista por mes, en español, y abre el resumen de un entrenamiento', async ({ page }) => {
    await expect(page.getByText('Tus entrenamientos realizados')).toBeVisible()
    await expect(filas(page).first()).toBeVisible()
    const meses = await page.getByRole('heading', { level: 2 }).allTextContents()
    expect(meses[0]).toMatch(
      /^(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Setiembre|Octubre|Noviembre|Diciembre) \d{4}$/,
    )
    const etiqueta = (await filas(page).first().getAttribute('aria-label'))!
    expect(etiqueta).toMatch(/^(Lun|Mar|Mié|Jue|Vie|Sáb|Dom) \d{1,2} [a-z]{3}, .+, programa .+, \d+ (min|h)/)
    await filas(page).first().click()
    await expect(page).toHaveURL(/\/cliente\/resumen\//)
    await expect(page.getByRole('button', { name: 'Volver al inicio' })).toBeVisible()
  })

  test('el filtro de programa deja solo ese programa', async ({ page }) => {
    await expect(filas(page).first()).toBeVisible()
    await page.getByRole('combobox', { name: 'Programa' }).selectOption({ label: 'Movilidad' })
    const etiquetas = await filas(page).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') ?? ''))
    expect(etiquetas.length).toBeGreaterThan(0)
    for (const e of etiquetas) expect(e).toContain('programa Movilidad')
  })

  test('en tema oscuro se ve sin desbordar', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('ition.tema', 'oscuro'))
    await page.reload()
    await expect(filas(page).first()).toBeVisible()
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(ancho).toBeLessThanOrEqual(0)
  })
})
