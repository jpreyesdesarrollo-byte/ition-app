import { describe, expect, it } from 'vitest'
import { rutaDeEntrada } from './entrada'

describe('rutaDeEntrada: al abrir la app se empieza en Inicio', () => {
  it('desde una pestaña de la barra vuelve a Inicio', () => {
    expect(rutaDeEntrada('/cliente/progreso')).toBe('/cliente')
    expect(rutaDeEntrada('/cliente/progreso?vista=fuerza')).toBe('/cliente')
    expect(rutaDeEntrada('/cliente/entrenamientos')).toBe('/cliente')
    expect(rutaDeEntrada('/cliente/entrenamientos/ejercicios')).toBe('/cliente')
    expect(rutaDeEntrada('/cliente/acceso')).toBe('/cliente')
    expect(rutaDeEntrada('/cliente/perfil')).toBe('/cliente')
  })
  it('Inicio y las pantallas de una tarea quedan como están', () => {
    expect(rutaDeEntrada('/cliente')).toBeNull()
    expect(rutaDeEntrada('/cliente/')).toBeNull()
    expect(rutaDeEntrada('/cliente/entrenar/a1/d1')).toBeNull()
    expect(rutaDeEntrada('/cliente/resumen/s1')).toBeNull()
    expect(rutaDeEntrada('/entrenador')).toBeNull()
    expect(rutaDeEntrada('')).toBeNull()
  })
})
