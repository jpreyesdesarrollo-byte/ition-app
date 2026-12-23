import { screen } from '@testing-library/react'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { cuotaDemo } from '@/demo/socio'
import { montarCliente } from '@/test/montar'

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

describe('Acceso', () => {
  afterEach(() => window.localStorage.clear())

  it('el QR en una hoja con el socio, su plan y la cuota al día (la misma fecha que Inicio)', async () => {
    montarCliente(crearRepositoriosDemo(), '/cliente/acceso')
    expect(await screen.findByRole('heading', { level: 1, name: 'Acceso' })).toBeInTheDocument()
    expect(await screen.findByText('Socio N.º 0173 · Libre mensual')).toBeInTheDocument()
    expect(await screen.findByText(`Cuota al día hasta el ${ddmm(cuotaDemo(new Date(), false))}`)).toBeInTheDocument()
    expect(screen.getByText('Mostralo en la recepción al entrar. Sirve una sola vez.')).toBeInTheDocument()
  })

  it('con la cuota vencida lo dice en rojo y con texto', async () => {
    window.localStorage.setItem('ition.demo.escenario', 'cuota-vencida')
    montarCliente(crearRepositoriosDemo(), '/cliente/acceso')
    const aviso = await screen.findByText(new RegExp(`^Cuota vencida el ${ddmm(cuotaDemo(new Date(), true))}`))
    expect(aviso).toHaveClass('text-peligro')
  })
})
