import { expect, test } from '@playwright/test'

test.describe('Acceso con QR (modo demostración)', () => {
  test('desde la barra inferior muestra el QR, la cuenta regresiva y el aviso de demostración', async ({ page }) => {
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    await page.goto('/cliente')
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Acceso' }).click()
    await expect(page).toHaveURL(/\/cliente\/acceso$/)
    await expect(page.getByRole('heading', { name: 'Acceso', level: 1 })).toBeVisible()
    await expect(page.getByRole('img', { name: /Código QR de/ }).locator('svg')).toBeVisible()
    await expect(page.getByText(/Se renueva en \d+ s/)).toBeVisible()
    await expect(page.getByText('Demostración: este QR no abre la puerta del club.')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(errores).toEqual([])
  })
})
