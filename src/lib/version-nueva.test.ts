import { beforeEach, describe, expect, it, vi } from 'vitest'
import { esErrorDeVersionVieja, recargarPorVersionNueva } from './version-nueva'

describe('esErrorDeVersionVieja: la app abierta quedó vieja y una pieza ya no está en el servidor', () => {
  it('reconoce el error de cada navegador', () => {
    expect(esErrorDeVersionVieja(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(esErrorDeVersionVieja(new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true)
    expect(esErrorDeVersionVieja(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(esErrorDeVersionVieja(new Error('Unable to preload CSS for /assets/a.css'))).toBe(true)
  })
  it('no confunde otros errores', () => {
    expect(esErrorDeVersionVieja(new Error('No se pudo guardar'))).toBe(false)
    expect(esErrorDeVersionVieja(null)).toBe(false)
    expect(esErrorDeVersionVieja('texto')).toBe(false)
  })
})

describe('recargarPorVersionNueva', () => {
  beforeEach(() => sessionStorage.clear())

  it('recarga una vez y no entra en un bucle si vuelve a fallar enseguida', () => {
    const recargar = vi.fn()
    expect(recargarPorVersionNueva(recargar, 1_000)).toBe(true)
    expect(recargar).toHaveBeenCalledTimes(1)
    expect(recargarPorVersionNueva(recargar, 5_000)).toBe(false)
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('pasado un rato puede volver a recargar (otra versión nueva)', () => {
    const recargar = vi.fn()
    recargarPorVersionNueva(recargar, 1_000)
    expect(recargarPorVersionNueva(recargar, 1_000 + 60_000)).toBe(true)
    expect(recargar).toHaveBeenCalledTimes(2)
  })
})
