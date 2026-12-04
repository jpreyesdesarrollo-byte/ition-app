import { expect, test } from '@playwright/test'

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

test.describe('Resumen del entrenamiento (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('al finalizar abre el resumen, y la sensación queda guardada', async ({ page }) => {
    await page.goto(`/cliente/entrenar/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`)
    await page.getByRole('listitem', { name: /^Serie 1,/ }).getByRole('button', { name: 'Confirmar serie 1' }).click()
    await page.getByRole('button', { name: 'Opciones del entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar igual' }).click()
    await expect(page).toHaveURL(/\/cliente\/resumen\//)
    // Quedaron series sin hacer: no dice «completado».
    await expect(page.getByRole('heading', { level: 1, name: 'Torso' })).toBeVisible()
    await expect(page.getByText('Entrenamiento guardado')).toBeVisible()
    await expect(page.getByText(/Registraste 1 de 19 series/)).toBeVisible()
    await expect(page.getByRole('button', { name: /Curl de bíceps/ })).toContainText('Omitido')

    await page.getByRole('radio', { name: 'Exigente', exact: true }).click()
    await expect(page.getByRole('radio', { name: 'Exigente', exact: true })).toHaveAttribute('aria-checked', 'true')
    // Espera a que quede escrito en el dispositivo antes de recargar.
    const id = decodeURIComponent(page.url().split('/resumen/')[1]!)
    await expect
      .poll(() =>
        page.evaluate(
          (sesionId) =>
            new Promise<string | null>((ok) => {
              const pedido = indexedDB.open('ition')
              pedido.onsuccess = () => {
                const leer = pedido.result.transaction('sesiones').objectStore('sesiones').get(sesionId)
                leer.onsuccess = () => ok((leer.result as { sensacion?: string } | undefined)?.sensacion ?? null)
              }
            }),
          id,
        ),
      )
      .toBe('exigente')
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Exigente', exact: true })).toHaveAttribute('aria-checked', 'true')

    await page.getByRole('button', { name: 'Volver al inicio' }).click()
    await expect(page).toHaveURL(/\/cliente$/)
  })

  test('después de entrenar, Inicio dice «Hecho hoy» y «Ver resumen» lo abre', async ({ page }) => {
    await page.goto(`/cliente/entrenar/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`)
    await page.getByRole('listitem', { name: /^Serie 1,/ }).getByRole('button', { name: 'Confirmar serie 1' }).click()
    await page.getByRole('button', { name: 'Opciones del entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar igual' }).click()
    await expect(page).toHaveURL(/\/cliente\/resumen\//)
    const resumen = page.url()

    await page.goto('/cliente')
    const portada = page.locator('section[aria-labelledby="titulo-portada"]')
    await expect(portada.getByText(/^Hecho hoy · \d\d:\d\d$/)).toBeVisible()
    await expect(portada.getByRole('heading', { name: 'Torso' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Próximo: / })).toBeVisible()
    // Hoy queda con su tilde en la semana.
    await expect(page.getByRole('list', { name: 'Tu semana' }).locator('[aria-current="date"]')).toContainText('entrenaste tu rutina')
    await portada.getByRole('button', { name: 'Ver resumen' }).click()
    await expect(page).toHaveURL(resumen)
    await expect(page.getByRole('heading', { name: 'Ejercicios', exact: true })).toBeVisible()
  })
})
