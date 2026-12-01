import type { AsignacionRutina } from './modelos'
import { dentroDelPrograma, estadoDelPrograma, programasEnCurso, programaVigenteEn } from './vigencia'

/** Del 2/11 al 29/11/2026. */
const base: AsignacionRutina = {
  id: 'a1',
  clienteId: 'c1',
  plantilla: { id: 'p1', nombre: 'Fuerza', descripcion: '', foto: null, dias: [] },
  fechaInicio: '2026-11-02',
  fechaFin: '2026-11-29',
  estado: 'activa',
  calendario: [],
}
const con = (cambios: Partial<AsignacionRutina>): AsignacionRutina => ({ ...base, ...cambios })

describe('estado del programa', () => {
  it('por fechas: pendiente, activo y finalizado', () => {
    expect(estadoDelPrograma(base, '2026-11-01')).toBe('pendiente')
    expect(estadoDelPrograma(base, '2026-11-02')).toBe('activo')
    expect(estadoDelPrograma(base, '2026-11-29')).toBe('activo')
    expect(estadoDelPrograma(base, '2026-11-30')).toBe('finalizado')
    expect(estadoDelPrograma(con({ fechaFin: null }), '2030-01-01')).toBe('activo')
  })

  it('el estado que cargó el entrenador: pausado o terminado antes de tiempo', () => {
    expect(estadoDelPrograma(con({ estado: 'pausada' }), '2026-11-10')).toBe('pausado')
    expect(estadoDelPrograma(con({ estado: 'pausada' }), '2026-12-10')).toBe('finalizado')
    expect(estadoDelPrograma(con({ estado: 'finalizada' }), '2026-11-10')).toBe('finalizado')
  })
})

describe('vigencia en una fecha', () => {
  const hoy = '2026-11-16'

  it('dentro del período: sus fechas, no su estado', () => {
    expect(dentroDelPrograma(base, '2026-11-01')).toBe(false)
    expect(dentroDelPrograma(base, '2026-11-02')).toBe(true)
    expect(dentroDelPrograma(base, '2026-11-30')).toBe(false)
  })

  it('activo: todo su período', () => {
    expect(programaVigenteEn(base, '2026-11-09', hoy)).toBe(true)
    expect(programaVigenteEn(base, hoy, hoy)).toBe(true)
    expect(programaVigenteEn(base, '2026-11-26', hoy)).toBe(true)
    expect(programaVigenteEn(base, '2026-12-01', hoy)).toBe(false)
  })

  it('pausado o finalizado: lo que ya pasó cuenta; de hoy en adelante, no', () => {
    for (const estado of ['pausada', 'finalizada'] as const) {
      const a = con({ estado })
      expect(programaVigenteEn(a, '2026-11-09', hoy)).toBe(true)
      expect(programaVigenteEn(a, hoy, hoy)).toBe(false)
      expect(programaVigenteEn(a, '2026-11-26', hoy)).toBe(false)
    }
  })

  it('por empezar: sus días desde el inicio, nada antes', () => {
    const futura = con({ fechaInicio: '2026-11-23' })
    expect(programaVigenteEn(futura, '2026-11-20', hoy)).toBe(false)
    expect(programaVigenteEn(futura, '2026-11-23', hoy)).toBe(true)
  })

  it('los programas propios son los que no terminaron', () => {
    const lista = [
      base,
      con({ id: 'p', estado: 'pausada' }),
      con({ id: 'f', estado: 'finalizada' }),
      con({ id: 'v', fechaFin: '2026-11-10' }),
    ]
    expect(programasEnCurso(lista, hoy).map((a) => a.id)).toEqual(['a1', 'p'])
  })
})
