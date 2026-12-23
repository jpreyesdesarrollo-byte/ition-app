import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { montarCliente } from '@/test/montar'
import { rutaEjercicios, rutaEntrenamientos } from '../rutas'

describe('Entrenar › Rutinas', () => {
  it('la rutina del profe en fotos: primero la que sigue, los hechos dicen «Hecho»; y las rutinas del club', async () => {
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrenar' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Rutinas' })).toHaveAttribute('aria-selected', 'true')
    const tuya = await screen.findByRole('region', { name: /Tu rutina/ })
    expect(within(tuya).getByText(/En orden, cuando vengas/)).toBeInTheDocument()
    const dias = within(within(tuya).getByRole('list', { name: 'Días de la rutina' })).getAllByRole('link')
    expect(dias[0]).toHaveAccessibleName(/^Te sigue/)
    expect(dias[0]).toHaveAttribute('href', expect.stringContaining('/cliente/rutina/'))
    expect(dias.filter((d) => /^Te sigue/.test(d.getAttribute('aria-label') ?? ''))).toHaveLength(1)
    expect(within(tuya).getByRole('link', { name: 'Historial' })).toBeInTheDocument()
    const club = screen.getByRole('region', { name: /Del club/ })
    expect(within(club).getAllByRole('link').length).toBeGreaterThanOrEqual(20)
  })

  it('«Cortas, para hoy»: hasta seis rutinas del club de 30 minutos o menos', async () => {
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    const cortas = await screen.findByRole('region', { name: 'Cortas, para hoy' })
    const links = within(cortas).getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    expect(links.length).toBeLessThanOrEqual(6)
    for (const l of links) expect(Number(/(\d+) min/.exec(l.textContent ?? '')?.[1])).toBeLessThanOrEqual(30)
  })

  it('los círculos de zona filtran las rutinas del club y esconden las cortas; tocar otra vez lo saca', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    const club = await screen.findByRole('region', { name: /Del club/ })
    const antes = within(club).getAllByRole('link').length
    const gluteos = screen.getByRole('button', { name: /^Glúteos, \d+ rutinas?$/ })
    await usuario.click(gluteos)
    expect(gluteos).toHaveAttribute('aria-pressed', 'true')
    const despues = within(club).getAllByRole('link')
    expect(despues.length).toBeLessThan(antes)
    expect(despues.length).toBeGreaterThan(0)
    expect(screen.queryByRole('region', { name: 'Cortas, para hoy' })).not.toBeInTheDocument()
    await usuario.click(gluteos)
    expect(screen.getByRole('region', { name: 'Cortas, para hoy' })).toBeInTheDocument()
  })

  it('el buscador encuentra por músculo y sin tildes, y esconde las cortas', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaEntrenamientos())
    await usuario.type(await screen.findByRole('searchbox', { name: 'Buscar rutina o músculo' }), 'gluteos')
    const club = screen.getByRole('region', { name: /Del club/ })
    expect(within(club).getAllByRole('link').every((l) => /glúteo|piernas/i.test(l.textContent ?? ''))).toBe(true)
    expect(screen.queryByRole('region', { name: 'Cortas, para hoy' })).not.toBeInTheDocument()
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

  it('con días fijos la primera foto es el próximo día fijo y cada día dice su día de la semana', async () => {
    montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    const tuya = await screen.findByRole('region', { name: /Tu rutina/ })
    expect(within(tuya).getByText(/Con días fijos/)).toBeInTheDocument()
    const dias = within(within(tuya).getByRole('list', { name: 'Días de la rutina' })).getAllByRole('link')
    expect(dias[0]).toHaveAccessibleName(/^Te toca (hoy|el (lunes|martes|miércoles|jueves|viernes|sábado|domingo))/)
    expect(dias.some((d) => /(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)/.test(d.textContent ?? ''))).toBe(true)
  })

  it('sin rutina del profe pregunta cuántos días puede venir y lleva a los planes de esos días', async () => {
    montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaEntrenamientos())
    const dias = await screen.findByRole('region', { name: '¿Cuántos días podés venir?' })
    const botones = within(dias).getAllByRole('link')
    expect(botones.map((b) => b.textContent)).toEqual(['2días', '3días', '4días', '5días'])
    expect(within(dias).getByRole('link', { name: '3 días' })).toHaveAttribute('href', '/cliente/elegir-plan?dias=3')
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

  it('la ficha: el nombre sobre la foto, los datos en fila, cómo se hace y dónde está en tu rutina', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/ejercicio/press-de-banca')
    expect(await screen.findByRole('heading', { level: 1, name: 'Press de banca' })).toBeInTheDocument()
    const datos = screen.getByRole('list', { name: 'Datos del ejercicio' })
    expect(within(datos).getByText('Zona').nextElementSibling).toHaveTextContent('Pecho')
    expect(within(datos).getByText('Equipo').nextElementSibling).toHaveTextContent('Barra')
    expect(within(datos).getByText('Nivel').nextElementSibling).toHaveTextContent('Intermedio')
    expect(within(screen.getByRole('list', { name: 'Cómo se hace' })).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(screen.getByText('Siempre con alguien que asista en cargas altas.')).toBeInTheDocument()
    const rutina = await screen.findByRole('link', { name: /Está en tu rutina/ })
    expect(rutina).toHaveTextContent(/Torso · día 2 de 3/)
    expect(rutina).toHaveTextContent(/\d+ × \d+(–\d+)? repeticiones · .* de descanso/)
    expect(rutina.getAttribute('href')).toContain('/cliente/rutina/')
    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument()
  })

  it('si el ejercicio no está en tu rutina no lo dice, y ofrece los otros de la zona en fotos', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/ejercicio/battle-ropes')
    expect(await screen.findByRole('heading', { level: 1, name: 'Battle ropes' })).toBeInTheDocument()
    const otros = screen.getByRole('region', { name: 'Otros de cardio' })
    expect(within(within(otros).getByRole('list')).getAllByRole('link')).toHaveLength(3)
    expect(within(otros).getByRole('link', { name: 'Ver los 3' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Está en tu rutina/ })).not.toBeInTheDocument()
  })

  it('un ejercicio que no existe lo dice', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/ejercicio/no-existe')
    expect(await screen.findByText('No encontramos ese ejercicio.')).toBeInTheDocument()
  })
})
