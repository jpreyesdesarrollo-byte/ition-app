import { readFileSync } from 'node:fs'
import { screen } from '@testing-library/react'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { montarCliente } from '@/test/montar'

describe('Perfil', () => {
  it('no ofrece tema: la app es siempre clara', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/perfil')
    expect(await screen.findByText('Tus datos')).toBeInTheDocument()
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
    expect(await screen.findByRole('button', { name: 'ver la cuota vencida' })).toBeInTheDocument()
  })

  it('los estilos no tienen variante oscura', () => {
    const estilos = readFileSync('src/core/theme/estilos.css', 'utf8')
    expect(estilos).not.toMatch(/data-tema/)
    expect(estilos).not.toMatch(/prefers-color-scheme:\s*dark/)
  })
})
