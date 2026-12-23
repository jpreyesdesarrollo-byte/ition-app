import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const tocar = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('./vibrar', () => ({ tocar }))
import { TirarParaActualizar } from './tirar-para-actualizar'

const tirar = (zona: HTMLElement, hasta: number) => {
  fireEvent.touchStart(zona, { touches: [{ clientY: 0, clientX: 0 }] })
  fireEvent.touchMove(zona, { touches: [{ clientY: hasta, clientX: 0 }] })
  fireEvent.touchEnd(zona, { changedTouches: [{ clientY: hasta, clientX: 0 }] })
}

describe('TirarParaActualizar', () => {
  beforeEach(() => {
    tocar.mockClear()
    window.scrollY = 0
  })

  it('tirar lo suficiente desde arriba actualiza una vez y vibra una vez', async () => {
    const actualizar = vi.fn(() => Promise.resolve())
    render(<TirarParaActualizar alActualizar={actualizar}><p>contenido</p></TirarParaActualizar>)
    await act(async () => tirar(screen.getByText('contenido'), 160))
    expect(actualizar).toHaveBeenCalledOnce()
    expect(tocar).toHaveBeenCalledOnce()
    expect(tocar).toHaveBeenCalledWith('seleccion')
  })

  it('un tirón corto no actualiza', async () => {
    const actualizar = vi.fn(() => Promise.resolve())
    render(<TirarParaActualizar alActualizar={actualizar}><p>contenido</p></TirarParaActualizar>)
    await act(async () => tirar(screen.getByText('contenido'), 30))
    expect(actualizar).not.toHaveBeenCalled()
  })

  it('si la página no está arriba de todo, no actualiza', async () => {
    window.scrollY = 200
    const actualizar = vi.fn(() => Promise.resolve())
    render(<TirarParaActualizar alActualizar={actualizar}><p>contenido</p></TirarParaActualizar>)
    await act(async () => tirar(screen.getByText('contenido'), 160))
    expect(actualizar).not.toHaveBeenCalled()
  })
})
