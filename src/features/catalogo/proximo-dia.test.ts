import type { AsignacionRutina } from '@/domain/modelos'
import type { EstadoSesionActiva } from '@/domain/sesion-activa'
import { proximoDia } from './proximo-dia'

const plan = {
  id: 'propio-1',
  plantilla: { dias: [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }] },
} as unknown as AsignacionRutina

const hecha = (diaId: string, finalizadaEn: string, asignacionId = 'propio-1', estado: EstadoSesionActiva = 'completada') =>
  ({ asignacionId, diaId, estado, finalizadaEn, fecha: finalizadaEn.slice(0, 10) })

describe('próximo día de un plan elegido por el socio', () => {
  it('sin sesiones, es el primer día', () => {
    expect(proximoDia(plan, [])).toBe('d1')
  })

  it('después del día 2 de 3, toca el día 3', () => {
    expect(proximoDia(plan, [hecha('d1', '2026-12-01T10:00:00Z'), hecha('d2', '2026-12-02T10:00:00Z')])).toBe('d3')
  })

  it('después del último día vuelve al primero', () => {
    expect(proximoDia(plan, [hecha('d3', '2026-12-02T10:00:00Z')])).toBe('d1')
  })

  it('un suelto en el medio no cambia el resultado', () => {
    const sesiones = [hecha('d1', '2026-12-01T10:00:00Z'), hecha('suelto-cardio-30-d1', '2026-12-02T10:00:00Z', 'suelto:suelto-cardio-30')]
    expect(proximoDia(plan, sesiones)).toBe('d2')
  })

  it('una sesión empezada y sin terminar no cuenta', () => {
    expect(proximoDia(plan, [hecha('d1', '2026-12-01T10:00:00Z'), hecha('d2', '2026-12-02T10:00:00Z', 'propio-1', 'en_curso')])).toBe('d2')
  })

  it('cuenta la sesión más nueva aunque llegue desordenada', () => {
    expect(proximoDia(plan, [hecha('d2', '2026-12-02T10:00:00Z'), hecha('d1', '2026-11-28T10:00:00Z')])).toBe('d3')
  })
})
