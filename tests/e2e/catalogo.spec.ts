import { expect, test, type Page } from '@playwright/test'

/**
 * Planes precargados y entrenamientos sueltos (modo demostración).
 * El socio sin rutina elige un plan; cualquiera puede hacer un suelto, que
 * queda registrado y no mueve el plan.
 */
const sinRutina = (page: Page) => page.addInitScript(() => window.localStorage.setItem('ition.demo.escenario', 'sin-rutina'))

test.describe('Planes y entrenamientos sueltos', () => {
  let errores: string[]
  test.beforeEach(async ({ page }) => {
    errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  })
  test.afterEach(() => expect(errores).toEqual([]))

  test('el socio sin rutina elige un plan, hace un suelto y el plan sigue donde estaba', async ({ page }) => {
    await sinRutina(page)
    await page.goto('/cliente')
    await expect(page.getByRole('heading', { name: 'Todavía no tenés una rutina' })).toBeVisible()
    await page.getByRole('button', { name: 'Elegí tu plan' }).click()

    await expect(page.getByRole('heading', { name: '¿Cuántos días podés entrenar por semana?' })).toBeVisible()
    await page.getByRole('link', { name: /^3 días/ }).click()
    const planes = page.getByRole('list', { name: 'Planes' }).getByRole('link')
    await expect(planes).toHaveCount(2)
    await planes.filter({ hasText: 'Empuje, tirón y piernas' }).click()
    await expect(page.getByRole('heading', { name: 'Empuje, tirón y piernas', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Día 1 · Empuje/ })).toBeVisible()
    await page.getByRole('button', { name: 'Elegir este plan' }).click()

    await expect(page).toHaveURL(/\/cliente$/)
    await expect(page.getByRole('heading', { name: 'Empuje', exact: true })).toBeVisible()
    await expect(page.getByText('Entrenamiento de hoy')).toBeVisible()

    // Otro día del mismo plan
    await page.getByRole('button', { name: 'Cambiar entrenamiento por hoy' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Piernas/ }).click()
    await expect(page.getByRole('heading', { name: 'Piernas', exact: true })).toBeVisible()

    // Un suelto
    await page.getByRole('button', { name: 'Cambiar entrenamiento por hoy' }).click()
    await page.getByRole('dialog').getByRole('link', { name: /Otro entrenamiento/ }).click()
    await expect(page.getByRole('heading', { name: 'Hoy hacé otra cosa' })).toBeVisible()
    await page.getByRole('link', { name: /Cardio 30 min/ }).click()
    await page.getByRole('button', { name: /^(Comenzar|Continuar) entrenamiento$/ }).click()
    await expect(page.getByRole('heading', { name: 'Bicicleta fija' })).toBeVisible()
    await page.getByRole('listitem', { name: /^Serie 1,/ }).getByRole('button', { name: 'Confirmar serie 1' }).click()
    await page.getByRole('button', { name: 'Opciones del entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar igual' }).click()
    await expect(page).toHaveURL(/\/cliente\/resumen\//)

    // Progreso suma la sesión
    await page.goto('/cliente/progreso?ver=constancia')
    await expect(page.getByText('Realizado', { exact: true })).toBeVisible()

    // El plan sigue sugiriendo el mismo día
    await page.goto('/cliente')
    await expect(page.getByText('Entrenamiento de hoy')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Empuje', exact: true })).toBeVisible()

    // Desde Perfil se cambia de plan
    await page.goto('/cliente/perfil')
    await page.getByRole('link', { name: 'Cambiar de plan' }).click()
    await expect(page.getByRole('heading', { name: '¿Cuántos días podés entrenar por semana?' })).toBeVisible()
  })

  test('el socio con profe no ve la elección de planes, pero puede hacer un suelto', async ({ page }) => {
    await page.goto('/cliente')
    await expect(page.getByRole('heading', { name: 'Mi programa' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Elegí tu plan' })).toHaveCount(0)
    await page.goto('/cliente/sueltos')
    await expect(page.getByRole('list', { name: 'Entrenamientos sueltos' }).getByRole('link')).toHaveCount(6)
    await page.goto('/cliente/elegir-plan')
    await expect(page.getByText('Tu profe ya te armó una rutina')).toBeVisible()
    await page.goto('/cliente/perfil')
    await expect(page.getByRole('link', { name: 'Cambiar de plan' })).toHaveCount(0)
  })
})
