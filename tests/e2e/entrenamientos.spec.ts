import { expect, test } from '@playwright/test'

test.describe('Entrenamientos (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await page.goto('/cliente')
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Entrenamientos' }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenamientos$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Entrenamientos' })).toBeVisible()
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('el destacado tiene una sola acción, según su estado, y nunca deja empezar un día futuro', async ({ page }) => {
    const destacado = page.getByRole('region', { name: 'Entrenamiento destacado' })
    await expect(destacado).toBeVisible()
    await expect(destacado.getByText(/^(En curso|Para hoy|Próximo · \p{L}{3} \d{1,2})/u)).toBeVisible()
    const accion = destacado.getByRole('button')
    await expect(accion).toHaveCount(1)
    const texto = (await accion.textContent())!.trim()
    await accion.click()
    if (texto === 'Ver rutina') {
      await expect(page).toHaveURL(/\/cliente\/rutina\/.+\?fecha=/)
      await expect(page.getByRole('button', { name: /^Disponible el / })).toBeDisabled()
    } else {
      expect(texto).toMatch(/^(Iniciar|Continuar) entrenamiento$/)
      await expect(page).toHaveURL(/\/cliente\/entrenar\/.+\?fecha=/)
    }
  })

  test('los próximos van en orden, en español y sin repetir el destacado; tocar uno abre su detalle', async ({ page }) => {
    const lista = page.getByRole('list', { name: 'Próximos entrenamientos' })
    const filas = lista.getByRole('button')
    await expect(filas.first()).toBeVisible()
    const nombres = await filas.evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') ?? ''))
    for (const n of nombres) expect(n).toMatch(/^(Hoy|(Lun|Mar|Mié|Jue|Vie|Sáb|Dom) \d{1,2}): /)
    const destacado = page.getByRole('region', { name: 'Entrenamiento destacado' })
    const titulo = await destacado.getByRole('heading').textContent()
    if ((await destacado.getByText('Para hoy').count()) > 0) expect(nombres.some((n) => n.startsWith(`Hoy: ${titulo}`))).toBe(false)
    await filas.last().click()
    await expect(page).toHaveURL(/\/cliente\/(rutina|resumen)\//)
  })

  test('Mi programa deja elegir entre los dos programas y vuelve a Entrenamientos', async ({ page }) => {
    await page.getByRole('button', { name: /Mi programa/ }).click()
    const hoja = page.getByRole('dialog', { name: 'Mis programas' })
    await expect(hoja.getByRole('button')).toHaveCount(3) // Fuerza, Movilidad y cerrar
    await hoja.getByRole('button', { name: /Fuerza/ }).click()
    await expect(page).toHaveURL(/\/cliente\/programa\/demo-asignacion-fuerza/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    await page.getByRole('button', { name: 'Volver' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Entrenamientos' })).toBeVisible()
  })

  test('Historial abre su lugar, con la pestaña Entrenamientos marcada, y vuelve', async ({ page }) => {
    await page.getByRole('button', { name: /Historial/ }).click()
    await expect(page).toHaveURL(/\/cliente\/entrenamientos\/historial$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Historial' })).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Entrenamientos' }),
    ).toHaveAttribute('aria-current', 'page')
    await page.getByRole('button', { name: 'Volver' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Entrenamientos' })).toBeVisible()
  })

  test('la barra inferior no tapa el último entrenamiento', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    const ultima = page.getByRole('list', { name: 'Próximos entrenamientos' }).getByRole('button').last()
    await expect(ultima).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const a = await ultima.boundingBox()
    const b = await nav.boundingBox()
    expect(a && b && a.y + a.height <= b.y).toBeTruthy()
  })
})
