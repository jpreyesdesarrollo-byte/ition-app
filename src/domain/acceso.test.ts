import { describe, expect, it } from 'vitest'
import { codigoQrDemo, ventanaQr } from './acceso'

describe('ventanaQr', () => {
  it('arranca la ventana con los 30 segundos enteros', () => {
    expect(ventanaQr(0)).toEqual({ ventana: 0, segundosRestantes: 30 })
  })

  it('en el último instante de la ventana queda 1 segundo', () => {
    expect(ventanaQr(29_999)).toEqual({ ventana: 0, segundosRestantes: 1 })
  })

  it('al cruzar los 30 segundos cambia de ventana y la cuenta vuelve a 30', () => {
    expect(ventanaQr(30_000)).toEqual({ ventana: 1, segundosRestantes: 30 })
  })
})

describe('codigoQrDemo', () => {
  it('usa el prefijo que valida el panel y una firma marcada como demostración', () => {
    expect(codigoQrDemo('abc', 7)).toBe('ITION1.abc.7.DEMO')
  })

  it('cambia cuando cambia la ventana', () => {
    expect(codigoQrDemo('abc', 7)).not.toBe(codigoQrDemo('abc', 8))
  })
})
