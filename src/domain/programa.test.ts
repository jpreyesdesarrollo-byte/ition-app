import type { AsignacionRutina, DiaEntrenamiento } from './modelos'
import {
  avanceDelPrograma,
  distribucionSemanal,
  limitesDelPrograma,
  numeroDeSemana,
  semanaDelPrograma,
  sesionesProgramadas,
} from './programa'
import type { SesionActiva } from './sesion-activa'

const dia = (id: string): DiaEntrenamiento => ({ id, nombre: id, enfoque: '', ejercicios: [] })

/** Lunes (superior) y jueves (inferior), 4 semanas: 2/11 al 29/11/2026. */
const fuerza: AsignacionRutina = {
  id: 'a1',
  clienteId: 'c1',
  plantilla: { id: 'p1', nombre: 'Fuerza', descripcion: '', foto: null, dias: [dia('superior'), dia('inferior')] },
  fechaInicio: '2026-11-02',
  fechaFin: '2026-11-29',
  estado: 'activa',
  calendario: [
    { diaSemana: 4, diaId: 'inferior' },
    { diaSemana: 1, diaId: 'superior' },
  ],
}
/** Otro programa: sábados. */
const movilidad: AsignacionRutina = {
  ...fuerza,
  id: 'a2',
  plantilla: { ...fuerza.plantilla, id: 'p2', dias: [dia('movilidad')] },
  fechaFin: null,
  calendario: [{ diaSemana: 6, diaId: 'movilidad' }],
}

let n = 0
function sesion(fecha: string, diaId: string, estado: SesionActiva['estado'] = 'completada', asignacionId = 'a1'): SesionActiva {
  return {
    id: `s${++n}`,
    clienteId: 'c1',
    asignacionId,
    diaId,
    rutina: diaId,
    programa: 'Fuerza',
    fecha,
    iniciadaEn: `${fecha}T10:00:00Z`,
    finalizadaEn: estado === 'completada' ? `${fecha}T11:00:00Z` : null,
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado,
    ejercicios: [],
    version: 1,
    actualizadaEn: `${fecha}T11:00:00Z`,
    sincronizada: false,
  }
}

describe('sesiones programadas', () => {
  it('cada una tiene identidad propia aunque la rutina se repita', () => {
    const s = sesionesProgramadas(fuerza, '2026-10-26', '2026-12-06')
    expect(s).toHaveLength(8) // 4 semanas × 2, nada antes del inicio ni después del fin
    expect(s[0]).toEqual({ id: 'a1|2026-11-02', asignacionId: 'a1', diaId: 'superior', fecha: '2026-11-02' })
    expect(new Set(s.map((x) => x.id)).size).toBe(8)
  })

  it('distribución semanal ordenada', () => {
    expect(distribucionSemanal(fuerza).map((x) => [x.diaSemana, x.dia.id])).toEqual([
      [1, 'superior'],
      [4, 'inferior'],
    ])
  })
})

describe('límites y semanas', () => {
  it('con fin: de la primera a la última semana, y entra en la de hoy', () => {
    expect(limitesDelPrograma(fuerza, new Date(2026, 10, 11))).toEqual({
      primera: '2026-11-02',
      ultima: '2026-11-23',
      total: 4,
      inicial: '2026-11-09',
      etapa: 'activo',
    })
    expect(numeroDeSemana(fuerza, '2026-11-09')).toBe(2)
  })

  it('por empezar abre en la primera; finalizado, en la última', () => {
    expect(limitesDelPrograma(fuerza, new Date(2026, 9, 20))).toMatchObject({ etapa: 'pendiente', inicial: '2026-11-02' })
    expect(limitesDelPrograma(fuerza, new Date(2026, 11, 10))).toMatchObject({ etapa: 'finalizado', inicial: '2026-11-23' })
  })

  it('sin fin: no hay total y se puede mirar unas semanas adelante', () => {
    expect(limitesDelPrograma(movilidad, new Date(2026, 10, 11))).toMatchObject({
      total: null,
      ultima: '2026-12-07',
      inicial: '2026-11-09',
    })
  })
})

describe('semana del programa', () => {
  // Hoy: miércoles 11/11. Lunes 9: superior hecho. Jueves 12: inferior pendiente. Sábado: otro programa.
  it('estado real de cada día, sin dar nada por hecho', () => {
    const dias = semanaDelPrograma(fuerza, [fuerza, movilidad], [sesion('2026-11-09', 'superior')], '2026-11-09', new Date(2026, 10, 11, 9))
    expect(dias.map((d) => d.estado)).toEqual(['completado', 'descanso', 'descanso', 'pendiente', 'descanso', 'otro_programa', 'descanso'])
    expect(dias[0]!.programada?.id).toBe('a1|2026-11-09')
    expect(dias[5]!.otraAsignacion?.id).toBe('a2')
  })

  it('pasado sin registro es omitido; hecho otro día de la semana, reprogramado; en curso se ve', () => {
    const sesiones = [sesion('2026-11-10', 'superior'), sesion('2026-11-12', 'inferior', 'en_curso')]
    const dias = semanaDelPrograma(fuerza, [fuerza], sesiones, '2026-11-09', new Date(2026, 10, 14))
    expect(dias[0]).toMatchObject({ estado: 'reprogramado', sesion: { fecha: '2026-11-10' } })
    expect(dias[3]!.estado).toBe('en_curso')
    const sinNada = semanaDelPrograma(fuerza, [fuerza], [], '2026-11-09', new Date(2026, 10, 14))
    expect(sinNada[0]!.estado).toBe('omitido')
  })

  it('pausado: lo que pasó se mantiene; de hoy en adelante no hay entrenamientos', () => {
    const pausado = { ...fuerza, estado: 'pausada' as const }
    const dias = semanaDelPrograma(pausado, [pausado], [sesion('2026-11-09', 'superior')], '2026-11-09', new Date(2026, 10, 11, 9))
    expect(dias.map((d) => d.estado)).toEqual(['completado', 'descanso', 'descanso', 'fuera', 'descanso', 'descanso', 'descanso'])
    expect(limitesDelPrograma(pausado, new Date(2026, 10, 11))).toMatchObject({ etapa: 'pausado', inicial: '2026-11-09' })
  })

  it('un programa pausado no aparece como «otro programa» en los días que vienen', () => {
    const otro = { ...movilidad, estado: 'pausada' as const }
    const dias = semanaDelPrograma(fuerza, [fuerza, otro], [], '2026-11-09', new Date(2026, 10, 11, 9))
    expect(dias[5]!.estado).toBe('descanso')
  })

  it('terminado antes de su fecha de fin: no se navega a semanas que no van a llegar', () => {
    const terminado = { ...fuerza, estado: 'finalizada' as const }
    expect(limitesDelPrograma(terminado, new Date(2026, 10, 11))).toMatchObject({
      etapa: 'finalizado',
      ultima: '2026-11-09',
      inicial: '2026-11-09',
    })
  })

  it('fuera del período del programa', () => {
    const dias = semanaDelPrograma(fuerza, [fuerza], [], '2026-11-30', new Date(2026, 10, 11))
    expect(dias.every((d) => d.estado === 'fuera')).toBe(true)
  })
})

describe('avance del programa', () => {
  it('con fin: cumplidas sobre el total del programa, no semanas transcurridas', () => {
    const sesiones = [sesion('2026-11-02', 'superior'), sesion('2026-11-05', 'inferior'), sesion('2026-11-09', 'superior')]
    // Hoy 13/11: tocaban 4 (2, 5, 9 y 12/11), se cumplieron 3. Total del programa: 8.
    const a = avanceDelPrograma(fuerza, sesiones, new Date(2026, 10, 13))
    expect(a).toEqual({ programadasHastaHoy: 4, cumplidas: 3, total: 8, fraccion: 3 / 8 })
  })

  it('sin fin: cumplidas sobre lo programado hasta hoy', () => {
    const a = avanceDelPrograma(movilidad, [sesion('2026-11-07', 'movilidad', 'completada', 'a2')], new Date(2026, 10, 15))
    expect(a).toEqual({ programadasHastaHoy: 2, cumplidas: 1, total: null, fraccion: 0.5 })
  })

  it('por empezar: nada hecho, sin porcentajes inventados', () => {
    expect(avanceDelPrograma(fuerza, [], new Date(2026, 9, 20))).toEqual({ programadasHastaHoy: 0, cumplidas: 0, total: 8, fraccion: 0 })
    expect(avanceDelPrograma(movilidad, [], new Date(2026, 9, 20))).toEqual({
      programadasHastaHoy: 0,
      cumplidas: 0,
      total: null,
      fraccion: null,
    })
  })

  it('pausado: el avance sigue contando lo que ya pasó', () => {
    const sesiones = [sesion('2026-11-02', 'superior'), sesion('2026-11-05', 'inferior'), sesion('2026-11-09', 'superior')]
    const a = avanceDelPrograma({ ...fuerza, estado: 'pausada' }, sesiones, new Date(2026, 10, 13))
    expect(a).toEqual({ programadasHastaHoy: 4, cumplidas: 3, total: 8, fraccion: 3 / 8 })
  })

  it('las sesiones de otro programa no cuentan', () => {
    const a = avanceDelPrograma(fuerza, [sesion('2026-11-02', 'superior', 'completada', 'a2')], new Date(2026, 10, 3))
    expect(a.cumplidas).toBe(0)
  })
})
