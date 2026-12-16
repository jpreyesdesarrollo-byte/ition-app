import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const llamadas = vi.hoisted(() => [] as string[])
vi.mock('./nativo', () => ({
  avisarFinDescanso: vi.fn(async (_d: Date, texto: string) => void llamadas.push(`avisar:${texto}`)),
  cancelarAvisoDescanso: vi.fn(async () => void llamadas.push('cancelar')),
  pedirPermisoAvisos: vi.fn(async () => void llamadas.push('permiso')),
  pantallaPrendida: vi.fn(async (si: boolean) => void llamadas.push(`prendida:${si}`)),
  brilloAlMaximo: vi.fn(async () => {
    llamadas.push('brillo')
    return async () => void llamadas.push('brillo-antes')
  }),
  barraDeEstado: vi.fn(async (l: string) => void llamadas.push(`barra:${l}`)),
}))

const { useAvisoDescanso, usePantallaPrendida, useBrilloAlMaximo, useBarraDeEstado } = await import('./use-nativo')

const esconder = (oculto: boolean) => {
  Object.defineProperty(document, 'visibilityState', { value: oculto ? 'hidden' : 'visible', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}
const esperar = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  llamadas.length = 0
  esconder(false)
  llamadas.length = 0
})

describe('useAvisoDescanso', () => {
  it('pide el permiso al empezar el descanso y avisa solo si la app queda de fondo', async () => {
    const termina = new Date(Date.now() + 60_000).toISOString()
    renderHook(() => useAvisoDescanso({ terminaEn: termina, pausado: false, texto: 'Va la serie 2' }))
    await esperar()
    expect(llamadas).toEqual(['permiso'])
    esconder(true)
    await esperar()
    expect(llamadas).toEqual(['permiso', 'avisar:Va la serie 2'])
    esconder(false)
    await esperar()
    expect(llamadas.at(-1)).toBe('cancelar')
  })

  it('en pausa o sin descanso no avisa', async () => {
    const termina = new Date(Date.now() + 60_000).toISOString()
    const { rerender } = renderHook((p: { terminaEn: string | null; pausado: boolean }) => useAvisoDescanso({ ...p, texto: 'x' }), {
      initialProps: { terminaEn: termina as string | null, pausado: true },
    })
    esconder(true)
    await esperar()
    rerender({ terminaEn: null, pausado: false })
    esconder(true)
    await esperar()
    expect(llamadas.filter((l) => l.startsWith('avisar'))).toEqual([])
  })

  it('al terminar el descanso cancela el aviso pendiente', async () => {
    const termina = new Date(Date.now() + 60_000).toISOString()
    const { rerender } = renderHook((p: { terminaEn: string | null }) => useAvisoDescanso({ ...p, pausado: false, texto: 'x' }), {
      initialProps: { terminaEn: termina as string | null },
    })
    await esperar()
    llamadas.length = 0
    rerender({ terminaEn: null })
    await esperar()
    expect(llamadas).toContain('cancelar')
  })

  it('al salir de la pantalla en pleno descanso cancela el aviso', async () => {
    const termina = new Date(Date.now() + 60_000).toISOString()
    const { unmount } = renderHook(() => useAvisoDescanso({ terminaEn: termina, pausado: false, texto: 'x' }))
    await esperar()
    llamadas.length = 0
    unmount()
    await esperar()
    expect(llamadas).toEqual(['cancelar'])
  })
})

describe('los demás', () => {
  it('pantalla prendida mientras está activo', async () => {
    const { rerender } = renderHook((a: boolean) => usePantallaPrendida(a), { initialProps: true })
    await esperar()
    rerender(false)
    await esperar()
    expect(llamadas).toEqual(['prendida:true', 'prendida:false'])
  })

  it('brillo al máximo y de vuelta al salir', async () => {
    const { unmount } = renderHook(() => useBrilloAlMaximo())
    await esperar()
    unmount()
    await esperar()
    expect(llamadas).toEqual(['brillo', 'brillo-antes'])
  })

  it('la barra de estado clara en la pantalla y oscura al salir', async () => {
    const { unmount } = renderHook(() => useBarraDeEstado('clara'))
    await esperar()
    unmount()
    await esperar()
    expect(llamadas).toEqual(['barra:clara', 'barra:oscura'])
  })
})
