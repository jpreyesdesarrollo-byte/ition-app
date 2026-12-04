import { expect, test } from '@playwright/test'

test.describe('Inicio del cliente (modo demostración)', () => {
  test.beforeEach(async ({ page }) => {
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await page.goto('/')
    await expect(page).toHaveURL(/\/cliente$/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    expect(errores).toEqual([])
  })

  test('la semana va de lunes a domingo, sin tocar, con hoy marcado', async ({ page }) => {
    const semana = page.getByRole('list', { name: 'Tu semana' })
    await expect(semana.getByRole('listitem')).toHaveCount(7)
    await expect(semana.getByRole('button')).toHaveCount(0)
    await expect(semana.locator('[aria-current="date"]')).toHaveCount(1)
  })

  test('la portada: lo de hoy en la foto, con «Ver rutina» blanco a todo el ancho', async ({ page }) => {
    const portada = page.locator('section[aria-labelledby="titulo-portada"]')
    await expect(portada.getByText(/día \d de \d$/i)).toBeVisible()
    await expect(page.getByTestId('datos-portada')).toHaveText(/^Fuerza · \d+ min · \d+ ejercicios$/)
    const boton = portada.getByRole('button', { name: 'Ver rutina' })
    const caja = await boton.boundingBox()
    const ancho = Math.min(page.viewportSize()!.width, 480)
    expect(caja!.height).toBeGreaterThanOrEqual(46)
    expect(caja!.width).toBeGreaterThan(ancho - 60)
    expect(await boton.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(255, 255, 255)')
  })

  test('«Ver rutina» abre el detalle y volver regresa al inicio', async ({ page }) => {
    const portada = page.locator('section[aria-labelledby="titulo-portada"]')
    const titulo = (await portada.getByRole('heading').textContent())!.trim()
    await portada.getByRole('button', { name: 'Ver rutina' }).click()
    await expect(page).toHaveURL(/\/cliente\/rutina\/.+\?fecha=\d{4}-\d{2}-\d{2}$/)
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible()
    // Pantalla de detalle: sin barra inferior.
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Volver' }).click()
    await expect(page).toHaveURL(/\/cliente$/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
  })

  test('en el detalle, el botón fijo no tapa el último ejercicio y la ficha se abre y cierra', async ({ page }) => {
    await page.locator('section[aria-labelledby="titulo-portada"]').getByRole('button', { name: 'Ver rutina' }).click()
    const filas = page.getByRole('list', { name: 'Ejercicios' }).getByRole('button')
    await expect(filas.first()).toBeVisible()
    const boton = page.getByRole('button', {
      name: /^(Comenzar entrenamiento|Ver resumen|Registrar entrenamiento|Continuar entrenamiento|Disponible el .+)$/,
    })
    // Abajo de todo, la última fila queda arriba del botón fijo (se vuelve a bajar
    // por si la pantalla todavía se estaba acomodando al abrir).
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        const ultimo = await filas.last().boundingBox()
        const caja = await boton.boundingBox()
        return !!ultimo && !!caja && ultimo.y + ultimo.height <= caja.y
      })
      .toBe(true)

    // Ficha del ejercicio.
    await filas.first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).first().click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('la navegación inferior lleva a cada sección y no tapa el contenido', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    await expect(nav.getByRole('link')).toHaveCount(5)

    // El final del programa queda por encima de la barra al bajar del todo (ya cargado todo).
    await expect(page.getByRole('region', { name: '¿Hoy otra cosa?' })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const ultimo = page.getByRole('region', { name: 'Mi programa' }).getByRole('button', { name: /Movilidad/ })
    const cajaUltimo = await ultimo.boundingBox()
    const cajaNav = await nav.boundingBox()
    expect(cajaUltimo && cajaNav && cajaUltimo.y + cajaUltimo.height <= cajaNav.y).toBeTruthy()

    await nav.getByRole('link', { name: 'Progreso' }).click()
    await expect(page.getByRole('heading', { name: 'Progreso', level: 1 })).toBeVisible()
    await nav.getByRole('link', { name: 'Perfil' }).click()
    await expect(page.getByRole('heading', { name: 'Martín Suárez' })).toBeVisible()
    await nav.getByRole('link', { name: 'Inicio' }).click()
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
  })

  test('sin conexión lo indica', async ({ page, context }) => {
    await context.setOffline(true)
    await expect(page.getByText(/Sin conexión/)).toBeVisible()
    await context.setOffline(false)
    await expect(page.getByText(/Sin conexión/)).toBeHidden()
  })

  test('la preferencia de fotos se elige en el perfil y solo baja la variante elegida', async ({ page }) => {
    const pedidas: string[] = []
    page.on('request', (r) => r.url().includes('/images/training/') && pedidas.push(r.url()))
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    await nav.getByRole('link', { name: 'Perfil' }).click()
    await page.getByRole('radio', { name: 'Masculinas' }).click()
    await expect(page.getByRole('radio', { name: 'Masculinas' })).toHaveAttribute('aria-checked', 'true')
    pedidas.length = 0
    await nav.getByRole('link', { name: 'Inicio' }).click()

    // «Piernas» en «¿Hoy otra cosa?» usa la foto de tren inferior; «Espalda», la de tren superior.
    const otra = page.getByRole('region', { name: '¿Hoy otra cosa?' })
    const piernas = otra.getByRole('link', { name: /^Piernas/ }).locator('img')
    await expect.poll(() => piernas.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain('lower-body-male')
    const espalda = otra.getByRole('link', { name: /^Espalda/ }).locator('img')
    // Las fotos que quedan a la derecha bajan recién al deslizar: se mira la que pide.
    await expect(espalda).toHaveAttribute('src', /upper-body-male/)
    expect(pedidas.some((u) => u.includes('lower-body-female'))).toBe(false)
  })

  test('ninguna foto de Inicio queda rota, con cada preferencia', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    for (const opcion of ['Masculinas', 'Femeninas'] as const) {
      await nav.getByRole('link', { name: 'Perfil' }).click()
      await page.getByRole('radio', { name: opcion }).click()
      await nav.getByRole('link', { name: 'Inicio' }).click()
      await expect(page.getByRole('region', { name: '¿Hoy otra cosa?' })).toBeVisible()
      await page.waitForLoadState('networkidle')
      const rotas = await page.evaluate(() =>
        [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
      )
      expect(rotas).toEqual([])
    }
  })
})

test.describe('Fechas con el navegador en inglés', () => {
  test.use({ locale: 'en-US' })

  test('días y fechas siguen en español', async ({ page }) => {
    await page.goto('/cliente')
    const semana = page.getByRole('list', { name: 'Tu semana' })
    await expect(semana.getByRole('listitem')).toHaveCount(7)
    await expect(semana).toContainText(/lunes/)
    await expect(semana).toContainText(/domingo/)
    await expect(page.locator('section[aria-labelledby="titulo-portada"]')).toBeVisible()
    await expect(page.locator('body')).not.toContainText(/\b(Monday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Done)\b/)
  })
})
