import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/nativo', () => ({ vibrar: vi.fn(async () => {}) }))
import { vibrar } from '@/lib/nativo'
import { instalarTacto, tocar } from './vibrar'

const vibro = vi.mocked(vibrar)

describe('tocar', () => {
  beforeEach(() => vibro.mockClear())
  it('selección es la leve, confirmación la de éxito y error la de error', async () => {
    await tocar('seleccion')
    await tocar('confirmacion')
    await tocar('error')
    expect(vibro.mock.calls.map((c) => c[0])).toEqual(['suave', 'exito', 'error'])
  })
})

describe('instalarTacto', () => {
  let sacar: () => void
  beforeEach(() => {
    vibro.mockClear()
    document.body.innerHTML = `
      <button id="si" data-tacto="seleccion"><span id="hijo">2</span></button>
      <button id="no" disabled data-tacto="seleccion">3</button>
      <button id="raro" data-tacto="otra">4</button>
      <button id="nada">5</button>`
    sacar = instalarTacto()
  })
  afterEach(() => sacar())

  it('un toque adentro de algo con data-tacto vibra con ese criterio', () => {
    document.getElementById('hijo')!.click()
    expect(vibro).toHaveBeenCalledWith('suave')
  })
  it('lo deshabilitado, lo desconocido y lo que no tiene data-tacto no vibran', () => {
    document.getElementById('no')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    document.getElementById('raro')!.click()
    document.getElementById('nada')!.click()
    expect(vibro).not.toHaveBeenCalled()
  })
  it('después de sacarlo no vibra más', () => {
    sacar()
    document.getElementById('si')!.click()
    expect(vibro).not.toHaveBeenCalled()
  })
})
