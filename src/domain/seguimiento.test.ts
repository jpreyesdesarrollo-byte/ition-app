import type { AsignacionRutina, DiaEntrenamiento } from './modelos'
import { constancia } from './progreso'
import { construirSemana } from './semana'
import type { SesionActiva } from './sesion-activa'
import { cicloEnOrden, metaSemanal, queToca, seguimientoDe } from './seguimiento'

const dia = (id: string): DiaEntrenamiento => ({ id, nombre: id.toUpperCase(), enfoque: '', ejercicios: [] })

function rutina(dias: string[], extra: Partial<AsignacionRutina> = {}): AsignacionRutina {
  return {
    id: 'as1',
    clienteId: 'c1',
    plantilla: { id: 'p1', nombre: 'Fuerza', descripcion: '', foto: null, dias: dias.map(dia) },
    fechaInicio: '2026-01-05',
    fechaFin: null,
    estado: 'activa',
    calendario: [],
    seguimiento: 'orden',
    ...extra,
  }
}

const hecha = (diaId: string, fecha: string, asignacionId = 'as1', estado: SesionActiva['estado'] = 'completada') =>
  ({ asignacionId, diaId, estado, fecha, iniciadaEn: `${fecha}T18:00:00Z`, finalizadaEn: `${fecha}T19:00:00Z` }) as unknown as SesionActiva

describe('seguimientoDe', () => {
  it('sin el campo, días fijos si tiene calendario y en orden si no', () => {
    expect(seguimientoDe({ calendario: [{ diaSemana: 1, diaId: 'a' }] })).toBe('dias_fijos')
    expect(seguimientoDe({ calendario: [] })).toBe('orden')
  })
})

describe('queToca · en orden', () => {
  const r = rutina(['d1', 'd2', 'd3', 'd4'])
  const hoy = new Date(2026, 11, 3, 10)

  it('sin sesiones toca el día 1 de 4', () => {
    expect(queToca(r, [], hoy)).toEqual({ diaId: 'd1', numero: 1, total: 4, fecha: null })
  })

  it('después del último vuelve al primero', () => {
    expect(queToca(r, [hecha('d3', '2026-11-28'), hecha('d4', '2026-12-01')], hoy).diaId).toBe('d1')
  })

  it('un suelto o una sesión abandonada no mueven el día', () => {
    const s = [hecha('d1', '2026-11-30'), hecha('suelto-cardio-30-d1', '2026-12-01', 'suelto:suelto-cardio-30'), hecha('d2', '2026-12-02', 'as1', 'abandonada')]
    expect(queToca(r, s, hoy)).toMatchObject({ diaId: 'd2', numero: 2 })
  })

  it('una rutina de un solo día siempre toca ese día', () => {
    expect(queToca(rutina(['unico']), [hecha('unico', '2026-12-01')], hoy)).toEqual({ diaId: 'unico', numero: 1, total: 1, fecha: null })
  })
})

describe('queToca · días fijos', () => {
  const r = rutina(['lun', 'jue'], { seguimiento: 'dias_fijos', calendario: [{ diaSemana: 1, diaId: 'lun' }, { diaSemana: 4, diaId: 'jue' }] })

  it('un miércoles toca el del jueves, con la fecha de mañana', () => {
    expect(queToca(r, [], new Date(2026, 11, 2, 10))).toEqual({ diaId: 'jue', numero: 2, total: 2, fecha: '2026-12-03' })
  })

  it('un jueves toca hoy', () => {
    expect(queToca(r, [], new Date(2026, 11, 3, 10))).toMatchObject({ diaId: 'jue', fecha: '2026-12-03' })
  })
})

describe('cicloEnOrden', () => {
  it('los días antes del que toca están hechos; el que toca sigue', () => {
    const r = rutina(['d1', 'd2', 'd3', 'd4'])
    expect(cicloEnOrden(r, [hecha('d1', '2026-11-30'), hecha('d2', '2026-12-01')]).map((x) => x.estado)).toEqual(['hecho', 'hecho', 'sigue', 'pendiente'])
  })

  it('sin sesiones, todo pendiente menos el primero', () => {
    expect(cicloEnOrden(rutina(['d1', 'd2']), []).map((x) => x.estado)).toEqual(['sigue', 'pendiente'])
  })
})

describe('metaSemanal', () => {
  it('en orden: los días de la rutina; días fijos: los del calendario', () => {
    expect(metaSemanal(rutina(['a', 'b', 'c']))).toBe(3)
    expect(metaSemanal(rutina(['a', 'b', 'c'], { seguimiento: 'dias_fijos', calendario: [{ diaSemana: 1, diaId: 'a' }, { diaSemana: 3, diaId: 'b' }] }))).toBe(2)
  })
})

describe('la semana y la constancia en orden', () => {
  it('construirSemana: en orden no hay días programados ni no realizados, solo lo hecho', () => {
    const r = rutina(['d1', 'd2', 'd3'], { calendario: [{ diaSemana: 1, diaId: 'd1' }, { diaSemana: 3, diaId: 'd2' }] })
    const semana = construirSemana(new Date(2026, 11, 3, 10), [r], new Set(['2026-12-01']))
    expect(semana.map((d) => d.estado)).toEqual(['descanso', 'completado', 'descanso', 'descanso', 'descanso', 'descanso', 'descanso'])
  })

  it('constancia: 3 días de rutina, 2 hechos y un suelto en una semana terminada → 2 de 3', () => {
    const r = rutina(['d1', 'd2', 'd3'])
    const s = [hecha('d1', '2026-11-23'), hecha('d2', '2026-11-25'), hecha('x', '2026-11-26', 'suelto:x')]
    const c = constancia([r], s, { desde: '2026-11-23', hasta: '2026-11-29' }, new Date(2026, 11, 3, 10))
    expect(c.programadas).toBe(3)
    expect(c.cumplidas).toBe(2)
  })
})
