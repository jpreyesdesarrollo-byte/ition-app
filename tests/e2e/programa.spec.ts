import { expect, test } from '@playwright/test'

test.describe('Mi programa (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    // La semana con fechas es de la rutina en días fijos (la de la demo va en orden).
    await page.addInitScript(() => window.localStorage.setItem('ition.demo.escenario', 'dias-fijos'))
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('desde Inicio abre el programa, recorre semanas y abre el resumen de un día hecho', async ({ page }) => {
    await page.goto('/cliente')
    await page.getByRole('region', { name: 'Mi programa' }).getByRole('button', { name: /Fuerza/ }).click()
    await expect(page).toHaveURL(/\/cliente\/programa\/demo-asignacion-fuerza/)
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toHaveCount(0)
    await expect(page.getByText(/Esta semana/)).toBeVisible()
    await expect(page.getByRole('list', { name: 'Días de la semana' }).getByRole('listitem')).toHaveCount(7)

    // En la demo, la semana pasada tiene días hechos: uno de ellos abre su resumen.
    await page.getByRole('button', { name: 'Semana anterior' }).click()
    await expect(page.getByText(/Esta semana/)).toHaveCount(0)
    const hecho = page.getByRole('list', { name: 'Días de la semana' }).getByRole('listitem').filter({ has: page.getByText('Completado') }).first()
    await hecho.getByRole('button').click()
    await expect(page).toHaveURL(/\/cliente\/resumen\/demo-sesion-/)
    await page.goBack()
    await expect(page).toHaveURL(/semana=/)

    await page.getByRole('tab', { name: 'Detalle' }).click()
    await expect(page.getByRole('region', { name: 'Distribución semanal' })).toBeVisible()
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true)
  })

  test('un programa con duración no deja pasar de su última semana', async ({ page }) => {
    // El bloque de la demo termina dos domingos después del lunes de esta semana: se pide una semana más allá.
    await page.goto('/cliente/programa/demo-asignacion-movilidad?semana=2099-01-05')
    await expect(page.getByText(/Semana 8 de 8/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Semana siguiente' })).toBeDisabled()
  })
})
