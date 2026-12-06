import { expect, test, type Page } from '@playwright/test'
import catalogo from '../../src/demo/catalogo.json' with { type: 'json' }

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
    await expect(page.getByRole('heading', { name: 'Armemos tu semana' })).toBeVisible()
    await page.getByRole('button', { name: 'Elegir mi plan' }).click()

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
    await expect(page.getByText('Tu plan · día 1 de 3')).toBeVisible()

    // Una del club, desde «¿Cuánto tiempo tenés hoy?» › «o elegí la zona»
    await page.getByRole('region', { name: '¿Cuánto tiempo tenés hoy?' }).getByRole('link', { name: 'o elegí la zona' }).click()
    await page.getByRole('button', { name: /^Cardio/ }).click()
    await page.getByRole('button', { name: 'Seguir · 1 elegido' }).click()
    await page.getByRole('radio', { name: '30 min' }).click()
    await page.getByRole('radio', { name: /Sala completa/ }).click()
    await page.getByRole('button', { name: 'Ver rutinas' }).click()
    await expect(page.getByRole('region', { name: /De tu (profe|plan)/ })).toHaveCount(0)
    await page.getByRole('link', { name: /Cardio 30 min/ }).click()
    await page.getByRole('button', { name: /^(Hacer esta hoy|Continuar entrenamiento)$/ }).click()
    await expect(page.getByRole('heading', { name: 'Jumping jacks' })).toBeVisible()
    await page.getByRole('listitem', { name: /^Serie 1,/ }).getByRole('button', { name: 'Confirmar serie 1' }).click()
    await page.getByRole('button', { name: 'Opciones del entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar entrenamiento' }).click()
    await page.getByRole('button', { name: 'Finalizar igual' }).click()
    await expect(page).toHaveURL(/\/cliente\/resumen\//)

    // Progreso suma la sesión
    await page.goto('/cliente/progreso?ver=constancia')
    await expect(page.getByText('Realizado', { exact: true })).toBeVisible()

    // Inicio dice que hoy hizo otra cosa y que el plan sigue en el mismo día
    await page.goto('/cliente')
    await expect(page.getByText('Hoy hiciste otra cosa')).toBeVisible()
    await expect(page.getByText('Tu rutina sigue donde estaba: el próximo es Empuje.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Hacer también el de hoy' })).toBeVisible()

    // Desde Perfil se cambia de plan
    await page.goto('/cliente/perfil')
    await page.getByRole('link', { name: 'Cambiar de plan' }).click()
    await expect(page.getByRole('heading', { name: '¿Cuántos días podés entrenar por semana?' })).toBeVisible()
  })

  test('el socio con profe no ve la elección de planes, pero puede hacer un suelto', async ({ page }) => {
    await page.goto('/cliente')
    await expect(page.locator('section[aria-labelledby="titulo-portada"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Elegir mi plan' })).toHaveCount(0)
    await page.goto('/cliente/sueltos')
    await expect(page.getByRole('list', { name: 'Entrenamientos sueltos' }).getByRole('link')).toHaveCount(catalogo.sueltos.length)
    await page.goto('/cliente/elegir-plan')
    await expect(page.getByText('Tu profe ya te armó una rutina')).toBeVisible()
    await page.goto('/cliente/perfil')
    await expect(page.getByRole('link', { name: 'Cambiar de plan' })).toHaveCount(0)
  })
})
