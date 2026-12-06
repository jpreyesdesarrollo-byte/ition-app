import { expect, test } from '@playwright/test'

test.describe('Entrenar hoy (modo demostración)', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > 600, 'en el celular')

  test('Inicio → 45 min → Piernas → sala → una del club → «Hacer esta hoy» abre el entrenamiento, sin barra en el flujo', async ({ page }) => {
    await page.goto('/cliente')
    const tiempo = page.getByRole('region', { name: '¿Cuánto tiempo tenés hoy?' })
    await tiempo.getByRole('link', { name: '45 min' }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenar-hoy\?min=45$/)
    const barra = page.getByRole('navigation', { name: 'Navegación principal' })
    await expect(barra).toHaveCount(0)
    await expect(page.getByText('Paso 1 de 3 · 45 min')).toBeVisible()
    await page.getByRole('button', { name: /^Piernas/ }).click()
    await page.getByRole('button', { name: 'Seguir · 1 elegido' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '¿Cuánto tiempo tenés?' })).toBeVisible()
    await expect(page.getByRole('radio', { name: '45 min' })).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('radio', { name: /Sala completa/ }).click()
    await page.getByRole('button', { name: 'Ver rutinas' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Para hoy te sirven' })).toBeVisible()
    await expect(barra).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.getByRole('region', { name: 'Del club' }).getByRole('link').first().click()
    await expect(page.getByRole('heading', { name: 'Qué trabaja' })).toBeVisible()
    await page.getByRole('button', { name: 'Hacer esta hoy' }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenar\/suelto/)
  })

  test('paso 1: elegir dos zonas y seguir', async ({ page }) => {
    await page.goto('/cliente/entrenar-hoy')
    await expect(page.getByRole('button', { name: 'Seguir' })).toBeDisabled()
    await page.getByRole('button', { name: /^Piernas/ }).click()
    await page.getByRole('button', { name: /^Glúteos/ }).click()
    await page.getByRole('button', { name: 'Seguir · 2 elegidos' }).click()
    await expect(page).toHaveURL(/zonas=piernas%2Cgluteos/)
  })
})
