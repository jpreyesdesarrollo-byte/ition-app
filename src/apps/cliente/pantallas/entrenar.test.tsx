import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { montarCliente } from '@/test/montar'
import { rutaEjercicios, rutaEntrenamientos } from '../rutas'

describe('Entrenar › Rutinas', () => {
  it('con la rutina del profe en orden: sus días con el que sigue y las rutinas del club', async () => {
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrenar' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Rutinas' })).toHaveAttribute('aria-selected', 'true')
    const tuya = await screen.findByRole('region', { name: /Tu rutina/ })
    expect(within(tuya).getByText('En orden, cuando vengas')).toBeInTheDocument()
    expect(within(tuya).getAllByText('Sigue')).toHaveLength(1)
    const club = screen.getByRole('region', { name: /Del club/ })
    expect(within(club).getAllByRole('link').length).toBeGreaterThanOrEqual(20)
  })

  it('los chips de zona filtran las rutinas del club', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    const club = await screen.findByRole('region', { name: /Del club/ })
    const antes = within(club).getAllByRole('link').length
    await usuario.click(screen.getByRole('button', { name: /^Glúteos/ }))
    const despues = within(club).getAllByRole('link')
    expect(despues.length).toBeLessThan(antes)
    expect(despues.length).toBeGreaterThan(0)
  })

  it('el buscador encuentra por músculo y sin tildes', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    await usuario.type(await screen.findByRole('searchbox', { name: 'Buscar rutina o músculo' }), 'gluteos')
    const club = screen.getByRole('region', { name: /Del club/ })
    expect(within(club).getAllByRole('link').every((l) => /glúteo|piernas/i.test(l.textContent ?? ''))).toBe(true)
  })

  it('el buscador de rutinas entiende «cola» y «ABDOMINALES»', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    const campo = await screen.findByRole('searchbox', { name: 'Buscar rutina o músculo' })
    await usuario.type(campo, 'cola')
    expect(within(screen.getByRole('region', { name: /Del club/ })).getAllByRole('link').length).toBeGreaterThan(0)
    await usuario.clear(campo)
    await usuario.type(campo, 'ABDOMINALES')
    expect(within(screen.getByRole('region', { name: /Del club/ })).getAllByRole('link').length).toBeGreaterThan(0)
  })

  it('con días fijos dice el día de la semana de cada día', async () => {
    montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    const tuya = await screen.findByRole('region', { name: /Tu rutina/ })
    expect(within(tuya).getByText('Con días fijos')).toBeInTheDocument()
    expect(within(tuya).getByText(/^Lunes/)).toBeInTheDocument()
  })

  it('sin rutina del profe ofrece elegir un plan', async () => {
    montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaEntrenamientos())
    expect(await screen.findByRole('link', { name: /Elegí tu plan/ })).toBeInTheDocument()
  })
})

describe('Entrenar › Ejercicios', () => {
  it('buscar «bíceps» encuentra el curl y abre su ficha con los pasos', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaEjercicios())
    expect(await screen.findByRole('tab', { name: 'Ejercicios' })).toHaveAttribute('aria-selected', 'true')
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar ejercicio o músculo' }), 'bíceps')
    expect(await screen.findByText(/^\d+ ejercicios? para «bíceps»$/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: /Curl de bíceps con mancuernas/ }))
    expect(router.state.location.pathname).toBe('/cliente/ejercicio/curl-de-biceps-con-mancuernas')
    expect(await screen.findByRole('heading', { level: 1, name: 'Curl de bíceps con mancuernas' })).toBeInTheDocument()
    const pasos = screen.getByRole('list', { name: 'Cómo se hace' })
    expect(within(pasos).getAllByRole('listitem').length).toBeGreaterThan(0)
  })

  it('la búsqueda queda en la dirección', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaEjercicios())
    await usuario.type(await screen.findByRole('searchbox', { name: 'Buscar ejercicio o músculo' }), 'cola')
    expect(router.state.location.search).toContain('q=cola')
  })

  it('un ejercicio que no existe lo dice', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/ejercicio/no-existe')
    expect(await screen.findByText('No encontramos ese ejercicio.')).toBeInTheDocument()
  })
})
