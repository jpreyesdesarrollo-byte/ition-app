import { describe, expect, it } from 'vitest'
import { tipoDeEntrada } from './entrada'

describe('tipoDeEntrada', () => {
  it('una pantalla de una tarea entra desde la derecha; una pestaña, con un fundido', () => {
    expect(tipoDeEntrada({ navegacion: 'PUSH', aPestana: false, reducido: false })).toBe('adelante')
    expect(tipoDeEntrada({ navegacion: 'PUSH', aPestana: true, reducido: false })).toBe('fundido')
  })
  it('volver es un fundido corto y reemplazar (cambiar de día) no anima', () => {
    expect(tipoDeEntrada({ navegacion: 'POP', aPestana: false, reducido: false })).toBe('atras')
    expect(tipoDeEntrada({ navegacion: 'REPLACE', aPestana: false, reducido: false })).toBe('ninguna')
  })
  it('con «reducir movimiento» nunca anima', () => {
    for (const navegacion of ['PUSH', 'POP', 'REPLACE'] as const) {
      for (const aPestana of [true, false]) expect(tipoDeEntrada({ navegacion, aPestana, reducido: true })).toBe('ninguna')
    }
  })
})
