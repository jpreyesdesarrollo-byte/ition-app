import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const estado = vi.hoisted(() => ({ permitir: vi.fn(async (_o: { activo: boolean }) => {}), nativo: true }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => estado.nativo },
  registerPlugin: () => ({ permitir: estado.permitir }),
}))
const permitir = estado.permitir
import { useSinGestoVolver } from './gesto-volver'

function SinGesto() {
  useSinGestoVolver()
  return null
}

describe('useSinGestoVolver', () => {
  beforeEach(() => permitir.mockClear())

  it('en el iPhone lo apaga al entrar y lo vuelve a prender al salir', () => {
    estado.nativo = true
    const { unmount } = render(<SinGesto />)
    expect(permitir).toHaveBeenLastCalledWith({ activo: false })
    unmount()
    expect(permitir).toHaveBeenLastCalledWith({ activo: true })
  })

  it('en la web no hace nada', () => {
    estado.nativo = false
    const { unmount } = render(<SinGesto />)
    unmount()
    expect(permitir).not.toHaveBeenCalled()
  })
})
