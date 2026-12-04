import { ASIGNACIONES_DEMO } from './datos'
import { historialDemo } from './historial'

describe('historial de la demostración', () => {
  it('la rutina en orden también tiene historia (sale de su calendario), en orden', () => {
    const fuerza = ASIGNACIONES_DEMO[0]!
    expect(fuerza.seguimiento).toBe('orden')
    const deFuerza = historialDemo(new Date(2026, 11, 3, 12)).filter((s) => s.asignacionId === fuerza.id)
    expect(deFuerza.length).toBeGreaterThan(20)
    const nombres = new Set(deFuerza.map((s) => fuerza.plantilla.dias.find((d) => d.id === s.diaId)?.nombre))
    expect(nombres).toEqual(new Set(['Piernas', 'Torso', 'Cuerpo completo']))
  })
})
