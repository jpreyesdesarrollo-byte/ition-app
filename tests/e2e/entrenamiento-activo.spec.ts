import { expect, test, type Page } from '@playwright/test'

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const ruta = () => `/cliente/entrenar/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`
const serie = (page: Page, n: number) => page.getByRole('listitem', { name: new RegExp(`^Serie ${n},`) })

test.describe('Entrenamiento activo (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('desde el detalle, comenzar abre la sesión del día', async ({ page }) => {
    await page.goto(`/cliente/rutina/demo-asignacion-fuerza/demo-dia-superior?fecha=${hoy()}`)
    await page.getByRole('button', { name: /^(Comenzar|Continuar) entrenamiento$/ }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenar\//)
    await expect(page.getByRole('heading', { name: 'Press de banca' })).toBeVisible()
    await expect(page.getByLabel('Ejercicio 1 de 6')).toBeVisible()
    // Sin barra de navegación principal: solo las acciones del entrenamiento.
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Acciones del entrenamiento' })).toBeVisible()
  })

  test('registra series, descansa y lo conserva al recargar', async ({ page }) => {
    await page.goto(ruta())
    const carga = serie(page, 1).getByRole('textbox', { name: /Carga/ })
    await carga.fill('62,5')
    // La sugerencia sale de la última sesión de Torso: se resta una a lo que haya.
    const reps = Number(await serie(page, 1).getByRole('textbox', { name: /Repeticiones/ }).inputValue())
    await serie(page, 1).getByRole('button', { name: /Restar una repetición/ }).click()
    await serie(page, 1).getByRole('button', { name: 'Confirmar serie 1' }).click()
    await expect(serie(page, 1)).toContainText('Completada')
    await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible()
    await expect(serie(page, 2).getByRole('textbox', { name: /Carga/ })).toHaveValue('62,5')

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Press de banca' })).toBeVisible()
    await expect(serie(page, 1)).toContainText('Completada')
    await expect(serie(page, 1).getByRole('textbox', { name: /Repeticiones/ })).toHaveValue(String(reps - 1))
    await expect(serie(page, 1).getByRole('textbox', { name: /Carga/ })).toHaveValue('62,5')
    await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible()
  })

  test('el descanso sigue contando con la pantalla en otro lado y termina', async ({ page }) => {
    await page.clock.install()
    await page.goto(ruta())
    await serie(page, 1).getByRole('button', { name: 'Confirmar serie 1' }).click()
    const reloj = page.getByRole('region', { name: 'Descanso' }).getByRole('timer')
    await expect(reloj).toHaveAccessibleName(/Quedan 01:30/)
    // Se va a otra pantalla y vuelve más tarde: el tiempo corrió igual.
    await page.goto('/cliente')
    await page.clock.fastForward(60_000)
    await page.goto(ruta())
    await expect(page.getByRole('region', { name: 'Descanso' }).getByRole('timer')).toHaveAccessibleName(/Quedan 00:(29|30)/)
    await page.clock.fastForward(31_000)
    await expect(page.getByRole('region', { name: 'Descanso' })).toHaveCount(0)
    await expect(serie(page, 2)).toContainText('En curso')
  })

  test('pausa y reanuda', async ({ page }) => {
    await page.goto(ruta())
    await page.getByRole('button', { name: 'Pausar entrenamiento' }).click()
    await expect(page.getByText('Entrenamiento en pausa')).toBeVisible()
    await expect(serie(page, 1).getByRole('button', { name: 'Confirmar serie 1' })).toBeDisabled()
    await page.reload()
    await expect(page.getByText('Entrenamiento en pausa')).toBeVisible()
    await page.getByRole('button', { name: 'Reanudar entrenamiento' }).click()
    await expect(page.getByText('Entrenamiento en pausa')).toHaveCount(0)
    await expect(serie(page, 1).getByRole('button', { name: 'Confirmar serie 1' })).toBeEnabled()
  })

  test('navega entre ejercicios sin completar lo pendiente', async ({ page }) => {
    await page.goto(ruta())
    await page.getByRole('button', { name: /Siguiente ejercicio/ }).click()
    await expect(page.getByRole('heading', { name: 'Remo con mancuerna' })).toBeVisible()
    await expect(page.getByLabel('Ejercicio 2 de 6')).toBeVisible()
    await page.getByRole('button', { name: 'Ejercicios', exact: true }).click()
    const hoja = page.getByRole('dialog', { name: 'Ejercicios' })
    await expect(hoja.getByRole('button', { name: /Press de banca/ })).toContainText('0 de 4 series')
    await hoja.getByRole('button', { name: /Curl de bíceps/ }).click()
    await expect(page.getByRole('heading', { name: 'Curl de bíceps' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Finalizar$/ })).toBeVisible()
    await expect(page.getByRole('progressbar', { name: 'Series completadas' })).toHaveAttribute('aria-valuenow', '0')
  })

  test('el tema oscuro usa el mismo diseño', async ({ page }) => {
    await page.goto('/cliente/perfil')
    await page.getByRole('radio', { name: 'Oscuro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await page.goto(ruta())
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await expect(page.getByRole('heading', { name: 'Press de banca' })).toBeVisible()
    const fondo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(fondo).toBe('rgb(14, 14, 14)')
    await page.goto('/cliente/perfil')
    await page.getByRole('radio', { name: 'Claro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro')
  })
})
