import { expect, test, type Page } from '@playwright/test'

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

test.describe('Progreso (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('se llega desde la barra inferior original y muestra Fuerza', async ({ page }) => {
    await page.goto('/cliente')
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    await expect(nav.getByRole('link')).toHaveText(['Inicio', 'Rutina', 'Acceso', 'Progreso', 'Perfil'])
    await nav.getByRole('link', { name: 'Progreso' }).click()
    await expect(page).toHaveURL(/\/cliente\/progreso$/)
    await expect(nav.getByRole('link', { name: 'Progreso' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { name: 'Progreso', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Evolución de fuerza' })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Período' })).toHaveValue('3m')
    await sinDesborde(page)
  })

  test('el período y el ejercicio cambian la gráfica y quedan en la dirección', async ({ page }) => {
    await page.goto('/cliente/progreso')
    const tabla = page.getByRole('table', { name: /Carga máxima en/ })
    const filas3m = await tabla.getByRole('row').count()
    await page.getByRole('combobox', { name: 'Período' }).selectOption('6m')
    await expect(page).toHaveURL(/periodo=6m/)
    await expect.poll(() => tabla.getByRole('row').count()).toBeGreaterThan(filas3m)

    await page.getByRole('combobox', { name: 'Ejercicio' }).selectOption({ label: 'Press de banca' })
    await expect(page.getByRole('table', { name: 'Carga máxima en Press de banca' })).toHaveCount(1)
    await expect(page.getByText('En press de banca', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText('En press de banca', { exact: true })).toBeVisible()
  })

  test('tocar la gráfica muestra la fecha y el valor del punto', async ({ page }) => {
    await page.goto('/cliente/progreso?periodo=30d')
    const grafica = page.getByRole('group', { name: /Usá las flechas/ })
    const caja = (await grafica.boundingBox())!
    await page.mouse.click(caja.x + 60, caja.y + caja.height / 2)
    const anuncio = page.locator('[aria-live="polite"]').first()
    await expect(anuncio).toHaveText(/\d+ [\p{L}]+.*: \d+(,\d)? (kg|rep|s)/u)
    await grafica.focus()
    await page.keyboard.press('End')
    const ultimo = await anuncio.textContent()
    await page.keyboard.press('ArrowLeft')
    await expect(anuncio).not.toHaveText(ultimo ?? '')
  })

  test('constancia y rendimiento, en claro y oscuro, sin desbordar', async ({ page }) => {
    await page.goto('/cliente/progreso')
    await page.getByRole('tab', { name: /Constancia/ }).click()
    await expect(page.getByRole('heading', { name: /Entrenamientos por semana/ })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Racha actual' })).toBeVisible()
    await sinDesborde(page)
    await page.getByRole('tab', { name: /Rendimiento/ }).click()
    await expect(page.getByRole('heading', { name: /Volumen por semana/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Sesiones comparables' })).toBeVisible()
    await sinDesborde(page)

    await page.goto('/cliente/perfil')
    await page.getByRole('radio', { name: 'Oscuro' }).click()
    await page.goto('/cliente/progreso?ver=rendimiento')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await expect(page.getByRole('heading', { name: /Volumen por semana/ })).toBeVisible()
  })

  test('un alumno que recién empieza ve el estado inicial', async ({ page }) => {
    await page.goto('/cliente/progreso?escenario=nuevo')
    await expect(page.getByText('Tu evolución empieza con cada entrenamiento')).toBeVisible()
    await expect(page.getByRole('group', { name: /Usá las flechas/ })).toHaveCount(0)
  })
})
