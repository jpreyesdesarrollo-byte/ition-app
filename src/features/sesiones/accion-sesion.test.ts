import { describe, expect, it } from 'vitest'
import { etiquetaAccionSesion } from './accion-sesion'

describe('etiquetaAccionSesion en versión corta (Inicio)', () => {
  it('deja solo el verbo para que el botón entre al lado de los datos', () => {
    expect(etiquetaAccionSesion('programado', true, { corta: true })).toBe('Comenzar')
    expect(etiquetaAccionSesion('en_curso', true, { corta: true })).toBe('Continuar')
    expect(etiquetaAccionSesion('no_realizado', true, { corta: true })).toBe('Registrar')
    expect(etiquetaAccionSesion('completado', true, { corta: true })).toBe('Ver resumen')
    expect(etiquetaAccionSesion('programado', false, { corta: true })).toBe('Ver rutina')
    expect(etiquetaAccionSesion('descanso', true, { corta: true })).toBeNull()
  })

  it('sin la opción mantiene el texto largo (Detalle de rutina)', () => {
    expect(etiquetaAccionSesion('programado')).toBe('Comenzar entrenamiento')
  })
})
