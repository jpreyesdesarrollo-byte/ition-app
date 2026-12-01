import { expect, test } from '@playwright/test'

/**
 * Entrenamiento por bloques (híbrido) en modo demostración. La semilla de la
 * demo arma la semana alrededor de «hoy»: se fija un jueves para que la
 * sesión de ejemplo (jueves) sea la de hoy y la de remo (sábado), futura.
 */
const JUEVES = new Date('2026-11-26T10:00:00')

test.describe('Entrenamiento híbrido (modo demostración)', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await page.clock.install({ time: JUEVES })
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('el resumen muestra los 4 bloques y el circuito con sus movimientos', async ({ page }) => {
    await page.goto('/cliente/entrenamientos')
    await page.getByRole('button', { name: /HYROX Conditioning.*Hoy/ }).click()
    await expect(page.getByRole('heading', { name: 'HYROX Conditioning' })).toBeVisible()
    const bloques = page.getByRole('list', { name: 'Bloques de la sesión' }).locator(':scope > li')
    await expect(bloques).toHaveCount(4)
    await expect(page.getByText('Bloque clave')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Carrera, 500 m/ })).toBeVisible()
    await expect(page.getByText(/Descanso · 90 s/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Comenzar entrenamiento' })).toBeEnabled()
  })

  test('el circuito cuenta rondas y descansos, y se recupera al recargar', async ({ page }) => {
    await page.goto('/cliente/hibrido/demo-hx-asig-3/entrenar')
    await expect(page.getByRole('heading', { name: /Trote suave/ })).toBeVisible()
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Completar' }).click()
    await expect(page.getByText('Circuito principal · Ronda 1 de 4')).toBeVisible()
    await page.getByRole('textbox', { name: 'Metros' }).fill('520')
    await page.getByRole('button', { name: 'Completar' }).click()
    await page.getByRole('button', { name: 'Completar' }).click()
    await page.getByRole('button', { name: 'Completar' }).click()
    await expect(page.getByRole('region', { name: 'Descanso' })).toContainText('Entre rondas')

    await page.reload()
    await expect(page.getByRole('region', { name: 'Descanso' })).toBeVisible()
    await page.getByRole('button', { name: 'Saltar descanso' }).click()
    await expect(page.getByText('Circuito principal · Ronda 2 de 4')).toBeVisible()
    await expect(page.getByRole('heading', { name: /Carrera/ })).toBeVisible()
  })

  test('una sesión futura no se empieza, ni con la dirección armada a mano', async ({ page }) => {
    await page.goto('/cliente/hibrido/demo-hx-asig-4')
    await expect(page.getByRole('button', { name: 'Comenzar entrenamiento' })).toBeDisabled()
    await page.goto('/cliente/hibrido/demo-hx-asig-4/entrenar')
    await expect(page.getByRole('heading', { name: 'Todavía no está disponible' })).toBeVisible()
  })

  test('la técnica muestra la foto y no ofrece reproducir si no hay video', async ({ page }) => {
    await page.goto('/cliente/hibrido/demo-hx-asig-3')
    await page.getByRole('button', { name: /^Wall Balls/ }).click()
    const ficha = page.getByRole('dialog', { name: 'Wall Balls' })
    await expect(ficha.getByRole('img', { name: 'Demostración: Wall Balls' })).toBeVisible()
    await expect(ficha.getByText(/Foto provisional/)).toBeVisible()
    await expect(ficha.locator('video')).toHaveCount(0)
    await expect(ficha.getByRole('button', { name: /Reproducir/ })).toHaveCount(0)
  })
})

test.describe('Constructor del entrenador (modo demostración)', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name === 'celular', 'El constructor se prueba en la compu.')
    await page.clock.install({ time: JUEVES })
  })

  test('crea una sesión híbrida, la completa y la asigna; queda guardada', async ({ page }) => {
    await page.goto('/entrenador/sesiones/nueva')
    await page.getByRole('button', { name: /Entrenamiento híbrido/ }).click()
    await expect(page).toHaveURL(/\/entrenador\/sesiones\//)
    await expect(page.getByText('Poné un título a la sesión.')).toBeVisible()

    await page.getByLabel('Título', { exact: true }).fill('Prueba de bloques')
    // El circuito: dos movimientos de la biblioteca híbrida.
    const circuito = page.getByRole('region', { name: /^Bloque 2/ })
    await circuito.getByRole('button', { name: 'Agregar movimiento' }).click()
    const selector = page.getByRole('dialog', { name: /Agregar movimientos/ })
    await selector.getByRole('button', { name: /^SkiErg/ }).click()
    await selector.getByRole('button', { name: /^Wall Balls/ }).click()
    await selector.getByRole('button', { name: 'Listo' }).click()
    for (const n of [1, 3]) {
      const bloque = page.getByRole('region', { name: new RegExp(`^Bloque ${n}`) })
      await bloque.getByRole('button', { name: 'Agregar movimiento' }).click()
      await page.getByRole('dialog', { name: /Agregar movimientos/ }).getByRole('button', { name: /^Movilidad/ }).click()
      await page.getByRole('button', { name: 'Listo' }).click()
    }
    await expect(page.getByText('La sesión está completa')).toBeVisible()
    // La vista previa muestra lo que recibe el alumno.
    await expect(page.getByRole('complementary', { name: 'Vista previa del alumno' }).getByText('Prueba de bloques')).toBeVisible()

    await page.getByRole('button', { name: 'Asignar' }).click()
    const dialogo = page.getByRole('dialog', { name: 'Asignar la sesión' })
    await dialogo.getByRole('checkbox', { name: 'Martín Suárez' }).check()
    await dialogo.getByRole('button', { name: 'Asignar' }).click()
    await expect(page.getByRole('region', { name: 'Asignada a' })).toContainText('Martín Suárez')

    await page.reload()
    await expect(page.getByLabel('Título', { exact: true })).toHaveValue('Prueba de bloques')
    await expect(page.getByRole('region', { name: 'Asignada a' })).toContainText('Martín Suárez')
  })
})
