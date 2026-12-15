import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ErrorDeRuta } from './error-de-ruta'

function Rompe({ error }: { error: Error }): never {
  throw error
}

function montar(error: Error) {
  const router = createMemoryRouter([{ path: '/', element: <Rompe error={error} />, errorElement: <ErrorDeRuta recargar={() => {}} /> }])
  render(<RouterProvider router={router} />)
}

describe('ErrorDeRuta', () => {
  beforeEach(() => sessionStorage.clear())

  it('con una versión nueva publicada dice que se está actualizando, sin el cartel en inglés', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    montar(new TypeError('Importing a module script failed.'))
    expect(await screen.findByText('Actualizando la app…')).toBeInTheDocument()
    expect(screen.queryByText(/Unexpected Application Error/)).not.toBeInTheDocument()
  })

  it('cualquier otro error: un mensaje en castellano y cómo seguir', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    montar(new Error('algo raro'))
    expect(await screen.findByRole('heading', { name: 'Algo no salió bien' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver a cargar' })).toBeInTheDocument()
    expect(screen.queryByText(/Hey developer/)).not.toBeInTheDocument()
  })
})
