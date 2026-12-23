import { espacioDelTeclado } from './teclado'

describe('espacioDelTeclado', () => {
  it('sin teclado, nada', () => {
    expect(espacioDelTeclado({ base: 852, alto: 852, vista: { alto: 852, arriba: 0 }, plugin: 0 })).toBe(0)
  })
  it('el teclado tapa y la pantalla no se achica: lo que mide la vista visible', () => {
    expect(espacioDelTeclado({ base: 852, alto: 852, vista: { alto: 547, arriba: 0 }, plugin: 0 })).toBe(305)
  })
  it('si la vista no avisa, alcanza con lo que dice el plugin del iPhone', () => {
    expect(espacioDelTeclado({ base: 852, alto: 852, vista: { alto: 852, arriba: 0 }, plugin: 305 })).toBe(305)
  })
  it('si el iPhone ya achicó la pantalla, no se suma de nuevo', () => {
    expect(espacioDelTeclado({ base: 852, alto: 547, vista: { alto: 547, arriba: 0 }, plugin: 305 })).toBe(0)
  })
  it('con la vista corrida hacia arriba, cuenta lo que queda tapado abajo', () => {
    expect(espacioDelTeclado({ base: 852, alto: 852, vista: { alto: 547, arriba: 100 }, plugin: 305 })).toBe(305)
  })
})
