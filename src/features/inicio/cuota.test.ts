import { describe, expect, it } from 'vitest'
import { estadoCuota } from './cuota'

describe('estadoCuota: la pastilla de arriba', () => {
  const hoy = new Date(2026, 11, 16, 12)
  it('al día: cuántos días quedan y cuánto del mes falta', () => {
    expect(estadoCuota('2026-12-31', hoy)).toEqual({ vencida: false, dias: 15, lleno: 0.5, texto: 'Cuota al día · quedan 15 días' })
  })
  it('el último día dice «vence hoy»', () => {
    expect(estadoCuota('2026-12-16', hoy)).toMatchObject({ vencida: false, dias: 0, texto: 'Cuota al día · vence hoy' })
  })
  it('un día: en singular', () => {
    expect(estadoCuota('2026-12-17', hoy).texto).toBe('Cuota al día · queda 1 día')
  })
  it('vencida: en rojo, sin aro', () => {
    expect(estadoCuota('2026-12-10', hoy)).toEqual({ vencida: true, dias: 0, lleno: 0, texto: 'Cuota vencida' })
  })
  it('el aro no pasa de lleno aunque quede más de un mes', () => {
    expect(estadoCuota('2027-03-01', hoy).lleno).toBe(1)
  })
})
