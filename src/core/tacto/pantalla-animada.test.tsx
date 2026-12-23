import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { PantallaAnimada } from './pantalla-animada'

function Marco() {
  const { pathname } = useLocation()
  return (
    <PantallaAnimada clave={pathname} aPestana={false}>
      <Outlet />
    </PantallaAnimada>
  )
}

const montar = () => {
  const router = createMemoryRouter(
    [{ element: <Marco />, children: [{ path: '/a', element: <p>A</p> }, { path: '/b', element: <p>B</p> }, { path: '/c', element: <p>C</p> }] }],
    { initialEntries: ['/a'] },
  )
  render(<RouterProvider router={router} />)
  return router
}
const entrada = (texto: string) => screen.getByText(texto).closest('[data-entrada]')?.getAttribute('data-entrada')

describe('PantallaAnimada', () => {
  it('ir a otra pantalla entra desde la derecha, reemplazar no anima y volver es un fundido', async () => {
    const router = montar()
    await act(() => router.navigate('/b'))
    expect(entrada('B')).toBe('adelante')
    expect(screen.getByText('B').closest('[data-entrada]')).toHaveClass('animate-entrar-adelante')
    await act(() => router.navigate('/c', { replace: true }))
    expect(entrada('C')).toBe('ninguna')
    await act(() => router.navigate(-1))
    expect(entrada('A')).toBe('atras')
  })
})
