import { readFileSync } from 'node:fs'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { montarCliente } from '@/test/montar'

describe('Perfil', () => {
  it('no ofrece tema: la app es siempre clara', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    expect(await screen.findByRole('heading', { name: 'Martín Suárez' })).toBeInTheDocument()
    expect(screen.queryByText(/Oscuro/)).not.toBeInTheDocument()
    expect(screen.queryByText(/^Sistema$/)).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: /tema|apariencia/i })).not.toBeInTheDocument()
  })

  it('muestra hasta cuándo está paga la cuota y cómo se paga', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    const plan = await screen.findByRole('list', { name: 'Tu plan' })
    expect(plan).toHaveTextContent(/Cuota\s*Al día hasta el \d+ de \w+/)
    expect(screen.getByText('Se paga en la recepción o por transferencia.')).toBeInTheDocument()
  })

  it('en la demo deja ver la cuota vencida', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    expect(await screen.findByRole('button', { name: 'Ver la cuota vencida' })).toBeInTheDocument()
  })

  it('las fotos de entrenamiento se eligen en una lista, con la elegida marcada', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    const grupo = await screen.findByRole('radiogroup', { name: 'Fotos de entrenamiento' })
    const opciones = within(grupo).getAllByRole('radio')
    expect(opciones.map((o) => o.textContent)).toEqual(['Femeninas', 'Masculinas', 'Neutras'])
    await usuario.click(within(grupo).getByRole('radio', { name: 'Masculinas' }))
    expect(within(grupo).getByRole('radio', { name: 'Masculinas' })).toHaveAttribute('aria-checked', 'true')
    expect(within(grupo).getAllByRole('radio').filter((o) => o.getAttribute('aria-checked') === 'true')).toHaveLength(1)
  })

  it('no muestra lo que todavía no está hecho', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    await screen.findByRole('heading', { name: 'Martín Suárez' })
    expect(screen.queryByText(/próxima etapa/)).not.toBeInTheDocument()
  })

  it('los estilos no tienen variante oscura', () => {
    const estilos = readFileSync('src/core/theme/estilos.css', 'utf8')
    expect(estilos).not.toMatch(/data-tema/)
    expect(estilos).not.toMatch(/prefers-color-scheme:\s*dark/)
  })
})
