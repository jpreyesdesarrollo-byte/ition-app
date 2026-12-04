import { expect, test } from '@playwright/test'

test.describe('Bibliotecas (modo demostración)', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, 'en el celular')

  test('desde la barra: Entrenar → Ejercicios → buscar «cola» → ficha sin barra → volver a la búsqueda', async ({ page }) => {
    await page.goto('/cliente')
    const barra = page.getByRole('navigation', { name: 'Navegación principal' })
    await barra.getByRole('link', { name: 'Entrenar' }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenamientos$/)
    await page.getByRole('tab', { name: 'Ejercicios' }).click()
    await page.getByRole('searchbox', { name: 'Buscar ejercicio o músculo' }).fill('cola')
    const primero = page.locator('main a[href*="/cliente/ejercicio/"]').first()
    await expect(primero).toBeVisible()
    await primero.click()
    await expect(page).toHaveURL(/\/cliente\/ejercicio\//)
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await page.goBack()
    await expect(page.getByRole('searchbox', { name: 'Buscar ejercicio o músculo' })).toHaveValue('cola')
  })

  test('Entrenar › Rutinas: la rutina del profe y las del club, sin desbordar', async ({ page }) => {
    await page.goto('/cliente/entrenamientos')
    await expect(page.getByRole('region', { name: /Tu rutina/ })).toBeVisible()
    await expect(page.getByRole('region', { name: /Del club/ }).getByRole('link').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})
