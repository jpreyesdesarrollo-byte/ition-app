import { aplicar, type EjercicioSesion, type SesionActiva } from './sesion-activa'
import { contraLaVezPasada, recordsDeSesion, resumenDeSesion } from './resumen'

type SerieCorta = [cantidad: number, carga: number | null, hecha?: boolean]
let n = 0

function ej(id: string, series: SerieCorta[], extra: Partial<EjercicioSesion> = {}): EjercicioSesion {
  return {
    ejercicioAsignadoId: `ea-${id}`,
    ejercicioId: id,
    nombre: id,
    claveFoto: null,
    medida: 'repeticiones',
    porLado: false,
    conPeso: true,
    unidadCarga: 'kg',
    objetivo: {
      series: series.length,
      repeticionesMin: 8,
      repeticionesMax: 12,
      segundos: null,
    },
    descansoSegundos: 60,
    series: series.map(([cantidad, carga, hecha = true], i) => ({
      id: `s${++n}`,
      numero: i + 1,
      cantidad,
      carga,
      estado: hecha ? 'completada' : 'pendiente',
      completadaEn: null,
      editada: false,
    })),
    ...extra,
  }
}

function sesion(fecha: string, ejercicios: EjercicioSesion[], extra: Partial<SesionActiva> = {}): SesionActiva {
  return {
    id: `ses-${++n}`,
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId: 'torso',
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha,
    iniciadaEn: `${fecha}T18:00:00.000Z`,
    finalizadaEn: `${fecha}T18:56:24.000Z`,
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado: 'completada',
    ejercicios,
    version: 3,
    actualizadaEn: `${fecha}T18:56:24.000Z`,
    sincronizada: false,
    ...extra,
  }
}

describe('resumenDeSesion', () => {
  it('cuenta lo registrado: duración sin pausas, series, volumen y estado de cada ejercicio', () => {
    const s = sesion(
      '2026-11-11',
      [
        ej('banca', [
          [12, 60],
          [10, 62.5],
          [8, 65],
          [8, 65],
        ]), // 720 + 625 + 520 + 520
        ej('remo', [
          [12, 22],
          [12, 22],
          [10, 22, false],
        ]), // 264 + 264
        ej('plancha', [[40, null]], { medida: 'tiempo', conPeso: false }),
        ej('curl', [
          [12, 10, false],
          [12, 10, false],
        ]),
      ],
      { tiempoPausadoMs: 4 * 60_000 },
    )
    const r = resumenDeSesion(s, [])
    expect(r.duracionMs).toBe((56 * 60 + 24 - 4 * 60) * 1000)
    expect(r.series).toEqual({ hechas: 7, total: 10 })
    expect(r.completa).toBe(false)
    expect(r.volumen).toBe(720 + 625 + 520 + 520 + 264 + 264)
    expect(r.repeticiones).toBe(12 + 10 + 8 + 8 + 12 + 12)
    expect(r.ejercicios.map((e) => e.estado)).toEqual(['completo', 'incompleto', 'completo', 'omitido'])
    expect(r.ejercicios[0]).toMatchObject({
      seriesHechas: 4,
      cantidad: { min: 8, max: 12 },
      carga: { min: 60, max: 65 },
    })
    expect(r.ejercicios[2]).toMatchObject({
      cantidad: { min: 40, max: 40 },
      carga: null,
    })
    expect(r.ejercicios[3]).toMatchObject({
      seriesHechas: 0,
      cantidad: null,
      carga: null,
    })
  })

  it('sin series con carga no hay volumen', () => {
    expect(resumenDeSesion(sesion('2026-11-11', [ej('flexiones', [[12, null]], { conPeso: false })]), []).volumen).toBeNull()
  })
})

describe('recordsDeSesion', () => {
  const previa = sesion('2026-11-04', [
    ej('banca', [
      [10, 60],
      [8, 62.5],
    ]),
    ej('dominadas', [[8, null]], { conPeso: false }),
  ])
  const masVieja = sesion('2026-10-28', [ej('banca', [[10, 57.5]])])

  it('es récord si supera la mejor marca anterior del mismo ejercicio', () => {
    const hoy = sesion('2026-11-11', [ej('banca', [[8, 65]]), ej('dominadas', [[10, null]], { conPeso: false })])
    const r = recordsDeSesion(hoy, [masVieja, previa, hoy])
    expect(r.map((x) => [x.nombre, x.anterior, x.valor, x.unidad])).toEqual([
      ['dominadas', 8, 10, 'rep'], // +25 %
      ['banca', 62.5, 65, 'kg'], // +4 %
    ])
  })

  it('igualar no es récord; la primera vez tampoco', () => {
    const hoy = sesion('2026-11-11', [ej('banca', [[8, 62.5]]), ej('remo', [[12, 30]])])
    expect(recordsDeSesion(hoy, [previa])).toEqual([])
  })

  it('no compara con sesiones posteriores ni con otros criterios', () => {
    const despues = sesion('2026-11-18', [ej('banca', [[8, 80]])])
    const conLibras = sesion('2026-11-01', [ej('banca', [[8, 140]], { unidadCarga: 'lb' })])
    const hoy = sesion('2026-11-11', [ej('banca', [[8, 65]])])
    expect(recordsDeSesion(hoy, [previa, despues, conLibras]).map((x) => x.valor)).toEqual([65])
  })
})

describe('sensación', () => {
  it('se guarda solo en una sesión completada', () => {
    const s = sesion('2026-11-11', [])
    const con = aplicar(s, { tipo: 'sesion.sensacion', valor: 'moderado' }, new Date())
    expect(con.sensacion).toBe('moderado')
    expect(con.version).toBe(s.version + 1)
    expect(aplicar(con, { tipo: 'sesion.sensacion', valor: 'moderado' }, new Date())).toBe(con)
    const enCurso = { ...s, estado: 'en_curso' as const }
    expect(aplicar(enCurso, { tipo: 'sesion.sensacion', valor: 'facil' }, new Date())).toBe(enCurso)
  })
})

describe('contraLaVezPasada', () => {
  it('compara cada ejercicio con la última vez que se hizo, con el mismo criterio', () => {
    const vieja = sesion('2026-11-01', [ej('banca', [[10, 50]]), ej('remo', [[10, 20]])])
    const previa = sesion('2026-11-04', [ej('banca', [[10, 55]])])
    const hoy = sesion('2026-11-11', [ej('banca', [[10, 57.5]]), ej('remo', [[10, 20]]), ej('curl', [[12, 10]])])
    const c = contraLaVezPasada(hoy, [vieja, previa, hoy])
    expect(c.get('banca')).toMatchObject({ diferencia: 2.5, anterior: 55, actual: 57.5, unidad: 'kg', fechaAnterior: '2026-11-04' })
    expect(c.get('remo')).toMatchObject({ diferencia: 0, fechaAnterior: '2026-11-01' })
    // La primera vez no tiene con qué comparar.
    expect(c.has('curl')).toBe(false)
  })

  it('no compara con sesiones posteriores ni sin completar', () => {
    const despues = sesion('2026-11-20', [ej('banca', [[10, 80]])])
    const abierta = sesion('2026-11-05', [ej('banca', [[10, 70]])], { estado: 'en_curso' })
    const hoy = sesion('2026-11-11', [ej('banca', [[10, 57.5]])])
    expect(contraLaVezPasada(hoy, [despues, abierta, hoy]).size).toBe(0)
  })
})
