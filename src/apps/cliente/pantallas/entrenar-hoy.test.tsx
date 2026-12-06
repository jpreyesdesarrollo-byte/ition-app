import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { montarCliente } from '@/test/montar'
import { rutaEntrenarHoy } from '../rutas'

describe('Entrenar hoy', () => {
  it('paso 1: sin zonas no deja seguir; con dos dice «Seguir · 2 elegidos» y pasa al paso 2', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaEntrenarHoy())
    expect(await screen.findByRole('heading', { level: 1, name: '¿Qué querés entrenar hoy?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Seguir/ })).toBeDisabled()
    await usuario.click(screen.getByRole('button', { name: /^Piernas/ }))
    await usuario.click(screen.getByRole('button', { name: /^Glúteos/ }))
    await usuario.click(screen.getByRole('button', { name: 'Seguir · 2 elegidos' }))
    expect(router.state.location.search).toContain('zonas=piernas%2Cgluteos')
    expect(await screen.findByRole('heading', { level: 1, name: '¿Cuánto tiempo tenés?' })).toBeInTheDocument()
  })

  it('empezando por el tiempo (desde Inicio): lo recuerda en el paso 1 y lo deja elegido en el paso 2', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaEntrenarHoy({ minutos: 30 }))
    expect(await screen.findByText('Paso 1 de 3 · 30 min')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /^Piernas/ }))
    await usuario.click(screen.getByRole('button', { name: 'Seguir · 1 elegido' }))
    expect(router.state.location.search).toContain('min=30')
    expect(await screen.findByRole('radio', { name: '30 min' })).toHaveAttribute('aria-checked', 'true')
    await usuario.click(screen.getByRole('radio', { name: /Sala completa/ }))
    await usuario.click(screen.getByRole('button', { name: 'Ver rutinas' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Para hoy te sirven' })).toBeInTheDocument()
  })

  it('paso 2: tiempo y equipo, y «Ver rutinas» lleva a los resultados', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaEntrenarHoy({ zonas: ['piernas'] }))
    await usuario.click(await screen.findByRole('radio', { name: '45 min' }))
    await usuario.click(screen.getByRole('radio', { name: /Sala completa/ }))
    await usuario.click(screen.getByRole('button', { name: 'Ver rutinas' }))
    expect(router.state.location.search).toContain('min=45')
    expect(await screen.findByRole('heading', { level: 1, name: 'Para hoy te sirven' })).toBeInTheDocument()
  })

  it('paso 3: primero el día de su rutina si trabaja la zona, después las del club', async () => {
    montarCliente(crearRepositoriosDemo({ sinHistorial: true }), rutaEntrenarHoy({ zonas: ['piernas', 'gluteos'], minutos: 45, equipo: 'sala' }))
    const profe = await screen.findByRole('region', { name: /De tu profe/ })
    expect(within(profe).getByText(/día 1 de 3/)).toBeInTheDocument()
    expect(within(profe).getByRole('link', { name: /Piernas/ })).toBeInTheDocument()
    const club = screen.getByRole('region', { name: 'Del club' })
    expect(within(club).getAllByRole('link').length).toBeGreaterThan(1)
  })

  it('sin profe no aparece «De tu profe»', async () => {
    montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaEntrenarHoy({ zonas: ['piernas'], minutos: 45, equipo: 'sala' }))
    expect(await screen.findByRole('region', { name: 'Del club' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /De tu profe/ })).not.toBeInTheDocument()
  })

  it('si no hay nada: lo dice y deja cambiar lo elegido', async () => {
    montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaEntrenarHoy({ zonas: ['brazos'], minutos: 20, equipo: 'sin_equipo' }))
    expect(await screen.findByText('No encontramos rutinas de brazos para hacer sin equipo.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cambiar lo elegido' })).toBeInTheDocument()
  })

  it('las que no entran en el tiempo dicen «Un poco más larga»', async () => {
    montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaEntrenarHoy({ zonas: ['hombros'], minutos: 20, equipo: 'sala' }))
    expect((await screen.findAllByText('Un poco más larga')).length).toBeGreaterThan(0)
  })
})
