import { expect, test } from '@playwright/test'

test.describe('Perfil del socio (modo demostración)', () => {
  test('muestra el número de socio, el club, el plan y el entrenador', async ({ page }) => {
    await page.goto('/cliente/perfil')
    await expect(page.getByRole('heading', { level: 1, name: 'Martín Suárez' })).toBeVisible()
    await expect(page.getByText('Socio N.º 0173 · ITION Fitness Club')).toBeVisible()
    const datos = page.getByRole('list', { name: 'Tu plan' })
    await expect(datos.getByText('Plan')).toBeVisible()
    await expect(datos.getByText('Libre mensual')).toBeVisible()
    await expect(datos.getByText('Entrenador')).toBeVisible()
    await expect(datos.getByText('Diego')).toBeVisible()
    await expect(page.getByText('Datos de demostración.')).toBeVisible()
  })
})
