import { expect, test } from '@playwright/test'

test.describe('Inicio del cliente (modo demostración)', () => {
  test.beforeEach(async ({ page }) => {
    // La semana con fechas es de la rutina en días fijos (la de la demo va en orden).
    await page.addInitScript(() => window.localStorage.setItem('ition.demo.escenario', 'dias-fijos'))
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await page.goto('/')
    await expect(page).toHaveURL(/\/cliente$/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    expect(errores).toEqual([])
  })

  test('arma la semana de lunes a domingo y cambia de día', async ({ page }) => {
    const semana = page.getByRole('region', { name: /tu semana/i })
    const dias = semana.getByRole('button')
    await expect(dias).toHaveCount(7)
    await dias.nth(6).click()
    await expect(page.getByRole('heading', { name: 'Descanso' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^((Comenzar|Continuar|Registrar) entrenamiento|Ver resumen)$/ })).toHaveCount(0)
    await dias.nth(0).click()
    await expect(page.getByRole('heading', { name: 'Piernas' })).toBeVisible()
  })

  test('el entrenamiento del día: etiqueta, título, datos, foto panorámica y «Ver rutina» a todo el ancho', async ({ page }) => {
    await page.getByRole('region', { name: /tu semana/i }).getByRole('button').nth(2).click()
    const torso = page.getByRole('region', { name: 'Torso' })
    await expect(torso.getByText(/^Entrenamiento (de hoy|de mañana|de ayer|del miércoles)$/)).toBeVisible()
    await expect(page.getByTestId('datos-entrenamiento')).toHaveText(/^Fuerza · \d+ min · 6 ejercicios$/)
    const foto = await torso.getByRole('img').boundingBox()
    const boton = await torso.getByRole('button', { name: 'Ver rutina' }).boundingBox()
    const titulo = await torso.getByRole('heading', { name: 'Torso' }).boundingBox()
    expect(foto && boton && titulo).toBeTruthy()
    // Datos arriba, la foto debajo (panorámica, unos 2,1:1) y el botón debajo de la foto, del mismo ancho.
    expect(foto!.y).toBeGreaterThan(titulo!.y + titulo!.height)
    expect(foto!.width / foto!.height).toBeGreaterThan(2)
    expect(foto!.width / foto!.height).toBeLessThan(2.2)
    expect(boton!.y).toBeGreaterThanOrEqual(foto!.y + foto!.height)
    expect(Math.abs(boton!.width - foto!.width)).toBeLessThan(2)
    expect(boton!.height).toBeGreaterThanOrEqual(46)
    // Márgenes laterales parejos.
    const ancho = page.viewportSize()!.width
    if (ancho <= 480) expect(Math.abs(foto!.x - (ancho - foto!.x - foto!.width))).toBeLessThan(2)
  })

  test('el botón del entrenamiento abre su detalle y volver regresa al inicio', async ({ page }) => {
    await page
      .getByRole('region', { name: /tu semana/i })
      .getByRole('button')
      .nth(2)
      .click()
    // Si el miércoles todavía no llegó, el botón solo deja ver la rutina.
    await page.getByRole('button', { name: /^(Comenzar|Ver resumen|Registrar|Ver rutina)$/ }).click()
    await expect(page).toHaveURL(/\/cliente\/rutina\/.+\?fecha=\d{4}-\d{2}-\d{2}$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Torso' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Ejercicios' }).getByRole('button')).toHaveCount(6)
    // Pantalla de detalle: sin barra inferior.
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Volver' }).click()
    await expect(page).toHaveURL(/\/cliente$/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
  })

  test('en el detalle, el botón fijo no tapa el último ejercicio y la ficha se abre y cierra', async ({ page }) => {
    await page
      .getByRole('region', { name: /tu semana/i })
      .getByRole('button')
      .nth(2)
      .click()
    // Si el miércoles todavía no llegó, el botón solo deja ver la rutina.
    await page.getByRole('button', { name: /^(Comenzar|Ver resumen|Registrar|Ver rutina)$/ }).click()
    const filas = page.getByRole('list', { name: 'Ejercicios' }).getByRole('button')
    await expect(filas).toHaveCount(6)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const ultimo = await filas.last().boundingBox()
    const boton = await page
      .getByRole('button', {
        name: /^(Comenzar entrenamiento|Ver resumen|Registrar entrenamiento|Continuar entrenamiento|Disponible el .+)$/,
      })
      .boundingBox()
    expect(ultimo && boton && ultimo.y + ultimo.height <= boton.y).toBeTruthy()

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

    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Perfil' }).click()
    await page.getByRole('radio', { name: 'Masculinas' }).click()
    await expect(page.getByRole('radio', { name: 'Masculinas' })).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Inicio' }).click()

    await page
      .getByRole('region', { name: /tu semana/i })
      .getByRole('button')
      .nth(0)
      .click()
    const foto = page.getByRole('region', { name: 'Piernas' }).getByAltText(/sentadilla con barra/i)
    await expect(foto).toBeVisible()
    await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain('lower-body-male')
    expect(pedidas.some((u) => u.includes('lower-body-female'))).toBe(false)

    // Torso no usa la foto de tren inferior.
    await page
      .getByRole('region', { name: /tu semana/i })
      .getByRole('button')
      .nth(2)
      .click()
    await expect(page.getByRole('heading', { name: 'Torso' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Torso' }).getByAltText(/sentadilla con barra/i)).toHaveCount(0)
  })

  test('movilidad sigue la preferencia y ninguna foto queda rota', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })

    for (const [opcion, archivo] of [
      ['Masculinas', 'mobility-male'],
      ['Femeninas', 'mobility-female'],
    ] as const) {
      await nav.getByRole('link', { name: 'Perfil' }).click()
      await page.getByRole('radio', { name: opcion }).click()
      await nav.getByRole('link', { name: 'Inicio' }).click()
      // Sábado: el día de movilidad usa la misma variante.
      await page
        .getByRole('region', { name: /tu semana/i })
        .getByRole('button')
        .nth(5)
        .click()
      const dia = page.getByRole('region', { name: 'Movilidad activa' }).getByRole('img')
      await expect.poll(() => dia.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(archivo)
    }

    // Ningún día de la semana deja una foto rota.
    const dias = page.getByRole('region', { name: /tu semana/i }).getByRole('button')
    for (let i = 0; i < 7; i++) {
      await dias.nth(i).click()
      await page.waitForLoadState('networkidle')
      const rotas = await page.evaluate(() =>
        [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
      )
      expect(rotas).toEqual([])
    }
  })

  test('torso usa las fotos de tren superior según la preferencia', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navegación principal' })
    for (const [opcion, archivo] of [
      ['Masculinas', 'upper-body-male'],
      ['Femeninas', 'upper-body-female'],
    ] as const) {
      await nav.getByRole('link', { name: 'Perfil' }).click()
      await page.getByRole('radio', { name: opcion }).click()
      await nav.getByRole('link', { name: 'Inicio' }).click()
      await page
        .getByRole('region', { name: /tu semana/i })
        .getByRole('button')
        .nth(2)
        .click()
      const foto = page.getByRole('region', { name: 'Torso' }).getByRole('img')
      await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(archivo)
      expect(await foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
    // Las de tren inferior y movilidad no cambian.
    await page
      .getByRole('region', { name: /tu semana/i })
      .getByRole('button')
      .nth(0)
      .click()
    await expect
      .poll(() =>
        page
          .getByRole('region', { name: 'Piernas' })
          .getByRole('img')
          .evaluate((img: HTMLImageElement) => img.currentSrc),
      )
      .toContain('lower-body-female')
    await page.getByRole('region', { name: /tu semana/i }).getByRole('button').nth(5).click()
    await expect
      .poll(() =>
        page
          .getByRole('region', { name: 'Movilidad activa' })
          .getByRole('img')
          .evaluate((img: HTMLImageElement) => img.currentSrc),
      )
      .toContain('mobility-female')
  })
})

test.describe('Fechas con el navegador en inglés', () => {
  test.use({ locale: 'en-US' })

  test('días y fechas siguen en español', async ({ page }) => {
    // La semana con fechas es de la rutina en días fijos (la de la demo va en orden).
    await page.addInitScript(() => window.localStorage.setItem('ition.demo.escenario', 'dias-fijos'))
    await page.goto('/cliente')
    const semana = page.getByRole('region', { name: /tu semana/i })
    await expect(semana.getByRole('button')).toHaveCount(7)
    await expect(semana).toContainText('Lun')
    await expect(semana).toContainText('Dom')
    await expect(semana).not.toContainText(/Mon|Sun/)
    await semana.getByRole('button').nth(0).click()
    await expect(page.getByText(/^Entrenamiento (de hoy|de ayer|de mañana|del lunes)$/)).toBeVisible()
    await page
      .getByRole('button', { name: /Fuerza/ })
      .first()
      .click()
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Done)\b/)
  })
})
