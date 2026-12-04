import type { AsignacionRutina } from './modelos'
import {
  agrupacionPara,
  comparacionesEquivalentes,
  constancia,
  evolucionesDeFuerza,
  principalesAvances,
  rachaSemanas,
  recordsDelPeriodo,
  rangoDePeriodo,
  rendimientoPorTramo,
  totalesRendimiento,
  variacion,
  variacionDe,
} from './progreso'
import type { EjercicioSesion, SesionActiva } from './sesion-activa'

// ── Fábricas de datos conocidos ────────────────────────────────────────────

type SerieCorta = [cantidad: number, carga: number | null, hecha?: boolean]

interface EjCorto {
  id: string
  nombre?: string
  conPeso?: boolean
  medida?: 'repeticiones' | 'tiempo'
  series: SerieCorta[]
}

let n = 0
function ej(e: EjCorto): EjercicioSesion {
  return {
    ejercicioAsignadoId: `ea-${e.id}`,
    ejercicioId: e.id,
    nombre: e.nombre ?? e.id,
    claveFoto: null,
    medida: e.medida ?? 'repeticiones',
    porLado: false,
    conPeso: e.conPeso ?? true,
    unidadCarga: 'kg',
    objetivo: {
      series: e.series.length,
      repeticionesMin: 8,
      repeticionesMax: 12,
      segundos: null,
    },
    descansoSegundos: 60,
    series: e.series.map(([cantidad, carga, hecha = true], i) => ({
      id: `s${++n}`,
      numero: i + 1,
      cantidad,
      carga,
      estado: hecha ? 'completada' : 'pendiente',
      completadaEn: hecha ? '2026-01-01T10:00:00Z' : null,
      editada: false,
    })),
  }
}

function sesion(fecha: string, ejercicios: EjCorto[], extra: Partial<SesionActiva> = {}): SesionActiva {
  return {
    id: `ses-${++n}`,
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId: 'torso',
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha,
    iniciadaEn: `${fecha}T10:00:00.000Z`,
    finalizadaEn: `${fecha}T11:00:00.000Z`,
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado: 'completada',
    ejercicios: ejercicios.map(ej),
    version: 1,
    actualizadaEn: `${fecha}T11:00:00.000Z`,
    sincronizada: false,
    ...extra,
  }
}

/** Fuerza los lunes y jueves desde el 5/1/2026 (lunes). */
const asignacion: AsignacionRutina = {
  id: 'a1',
  clienteId: 'c1',
  plantilla: {
    id: 'p1',
    nombre: 'Fuerza',
    descripcion: '',
    foto: null,
    dias: [{ id: 'torso', nombre: 'Torso', enfoque: '', ejercicios: [] }],
  },
  fechaInicio: '2026-01-05',
  fechaFin: null,
  estado: 'activa',
  calendario: [
    { diaSemana: 1, diaId: 'torso' },
    { diaSemana: 4, diaId: 'torso' },
  ],
}

const todo = { desde: '2026-01-01', hasta: '2026-12-31' }

// ── Período ────────────────────────────────────────────────────────────────

describe('rangoDePeriodo', () => {
  const hoy = new Date(2026, 10, 15) // 15/11/2026
  it('arma cada período hasta hoy inclusive', () => {
    expect(rangoDePeriodo('30d', hoy, null)).toEqual({
      desde: '2026-10-17',
      hasta: '2026-11-15',
    })
    expect(rangoDePeriodo('3m', hoy, null)).toEqual({
      desde: '2026-08-16',
      hasta: '2026-11-15',
    })
    expect(rangoDePeriodo('6m', hoy, null)).toEqual({
      desde: '2026-05-16',
      hasta: '2026-11-15',
    })
    expect(rangoDePeriodo('1a', hoy, null)).toEqual({
      desde: '2025-11-16',
      hasta: '2026-11-15',
    })
    expect(rangoDePeriodo('todo', hoy, '2026-01-05')).toEqual({
      desde: '2026-01-05',
      hasta: '2026-11-15',
    })
    expect(rangoDePeriodo('todo', hoy, null)).toEqual({
      desde: '2026-11-15',
      hasta: '2026-11-15',
    })
  })
  it('no se pasa de mes en los meses cortos', () => {
    expect(rangoDePeriodo('3m', new Date(2026, 4, 31), null).desde).toBe('2026-03-01') // 31/5 → 28/2 + 1
  })
  it('agrupa por semana hasta 14 semanas y por mes después', () => {
    expect(agrupacionPara({ desde: '2026-08-16', hasta: '2026-11-15' })).toBe('semana')
    expect(agrupacionPara({ desde: '2026-05-16', hasta: '2026-11-15' })).toBe('mes')
  })
})

// ── Variación ──────────────────────────────────────────────────────────────

describe('variacion', () => {
  it('calcula diferencia y porcentaje', () => {
    expect(variacion(55, 65)).toEqual({
      anterior: 55,
      actual: 65,
      diferencia: 10,
      porcentaje: (10 / 55) * 100,
    })
    expect(variacion(40, 37.5).diferencia).toBe(-2.5)
  })
  it('sin base válida no hay porcentaje', () => {
    expect(variacion(0, 10).porcentaje).toBeNull()
  })
})

// ── Fuerza ─────────────────────────────────────────────────────────────────

describe('evolucionesDeFuerza', () => {
  const sesiones = [
    sesion('2026-03-02', [
      {
        id: 'banca',
        series: [
          [10, 55],
          [8, 57.5],
          [12, 70, false],
        ],
      }, // la pendiente no cuenta
      {
        id: 'dominadas',
        conPeso: false,
        series: [
          [8, null],
          [7, null],
        ],
      },
      { id: 'plancha', conPeso: false, medida: 'tiempo', series: [[40, null]] },
    ]),
    sesion('2026-03-05', [{ id: 'banca', series: [[10, 60]] }]),
    sesion('2026-03-09', [
      {
        id: 'banca',
        series: [
          [8, 65],
          [8, 62.5],
        ],
      },
      { id: 'dominadas', conPeso: false, series: [[12, null]] },
    ]),
    sesion('2026-03-12', [{ id: 'banca', series: [[10, 999]] }], {
      estado: 'abandonada',
    }), // descartada: no cuenta
  ]

  it('una línea por ejercicio y criterio, con la mejor marca de cada día', () => {
    const ev = evolucionesDeFuerza(sesiones, todo)
    const banca = ev.find((e) => e.ejercicioId === 'banca')!
    expect(banca).toMatchObject({ criterio: 'carga_maxima', unidad: 'kg' })
    expect(banca.puntos).toEqual([
      { fecha: '2026-03-02', valor: 57.5 },
      { fecha: '2026-03-05', valor: 60 },
      { fecha: '2026-03-09', valor: 65 },
    ])
    expect(ev.find((e) => e.ejercicioId === 'dominadas')).toMatchObject({
      criterio: 'repeticiones_maximas',
      unidad: 'rep',
      puntos: [{ valor: 8 }, { valor: 12 }],
    })
    expect(ev.find((e) => e.ejercicioId === 'plancha')).toMatchObject({
      criterio: 'segundos_maximos',
      unidad: 's',
    })
    // La más completa primero.
    expect(ev[0]!.ejercicioId).toBe('banca')
  })

  it('respeta el rango', () => {
    const ev = evolucionesDeFuerza(sesiones, {
      desde: '2026-03-04',
      hasta: '2026-03-31',
    })
    expect(ev.find((e) => e.ejercicioId === 'banca')!.puntos.map((p) => p.valor)).toEqual([60, 65])
  })

  it('compara la primera y la última marca del rango', () => {
    const banca = evolucionesDeFuerza(sesiones, todo).find((e) => e.ejercicioId === 'banca')!
    expect(variacionDe(banca)).toMatchObject({
      anterior: 57.5,
      actual: 65,
      diferencia: 7.5,
    })
    expect(variacionDe(banca)!.porcentaje).toBeCloseTo(13.043, 2)
    expect(variacionDe({ puntos: [{ fecha: '2026-03-02', valor: 50 }] })).toBeNull()
  })

  it('principales avances: solo mejoras, primero las que tienen historia', () => {
    const avances = principalesAvances(evolucionesDeFuerza(sesiones, todo))
    // Dominadas +50 % con 2 registros va después de banca +13 % con 3.
    expect(avances.map((a) => a.ejercicioId)).toEqual(['banca', 'dominadas'])
    expect(avances[1]!.variacion.porcentaje).toBe(50)
    // Plancha tiene un solo registro: no hay avance que mostrar.
    expect(avances.some((a) => a.ejercicioId === 'plancha')).toBe(false)
  })

  it('no muestra como avance una caída', () => {
    const caida = [sesion('2026-03-02', [{ id: 'x', series: [[8, 60]] }]), sesion('2026-03-09', [{ id: 'x', series: [[8, 55]] }])]
    expect(principalesAvances(evolucionesDeFuerza(caida, todo))).toEqual([])
  })
})

// ── Constancia ─────────────────────────────────────────────────────────────

describe('constancia', () => {
  const banca = (): EjCorto => ({ id: 'banca', series: [[10, 60]] })

  it('compara lo programado con lo hecho, sin penalizar días sin nada programado', () => {
    // Semana del 5/1: lunes 5 y jueves 8 programados. Semana del 12/1: lunes 12 y jueves 15.
    const sesiones = [sesion('2026-01-05', [banca()]), sesion('2026-01-08', [banca()]), sesion('2026-01-12', [banca()])]
    const c = constancia([asignacion], sesiones, { desde: '2026-01-05', hasta: '2026-01-18' }, new Date(2026, 0, 20))
    expect(c).toMatchObject({ programadas: 4, cumplidas: 3, realizadas: 3 })
    expect(c.porcentaje).toBe(75)
    expect(c.tramos.map((t) => [t.desde, t.programadas, t.cumplidas])).toEqual([
      ['2026-01-05', 2, 2],
      ['2026-01-12', 2, 1],
    ])
  })

  it('un programa que hoy está pausado o finalizado sigue contando las semanas en que estuvo en marcha', () => {
    const sesiones = [sesion('2026-01-05', [banca()]), sesion('2026-01-08', [banca()]), sesion('2026-01-12', [banca()])]
    const rango = { desde: '2026-01-05', hasta: '2026-01-18' }
    for (const estado of ['pausada', 'finalizada'] as const) {
      const c = constancia([{ ...asignacion, estado }], sesiones, rango, new Date(2026, 0, 20))
      expect(c).toMatchObject({ programadas: 4, cumplidas: 3, realizadas: 3 })
    }
  })

  it('un entrenamiento hecho otro día de la misma semana cumple; uno extra no suma de más', () => {
    // Lunes 5 no, pero martes 6 sí; jueves 8 y sábado 10 también.
    const sesiones = [sesion('2026-01-06', [banca()]), sesion('2026-01-08', [banca()]), sesion('2026-01-10', [banca()])]
    const c = constancia([asignacion], sesiones, { desde: '2026-01-05', hasta: '2026-01-11' }, new Date(2026, 0, 20))
    expect(c).toMatchObject({
      programadas: 2,
      cumplidas: 2,
      realizadas: 3,
      porcentaje: 100,
    })
  })

  it('hoy no cuenta como faltado hasta que pasa', () => {
    // Hoy es jueves 8: lo del lunes está hecho, lo de hoy todavía no.
    const c = constancia(
      [asignacion],
      [sesion('2026-01-05', [banca()])],
      { desde: '2026-01-05', hasta: '2026-01-08' },
      new Date(2026, 0, 8, 9),
    )
    expect(c).toMatchObject({ programadas: 1, cumplidas: 1, porcentaje: 100 })
  })

  it('sin rutinas programadas no hay porcentaje', () => {
    const c = constancia([], [sesion('2026-01-05', [banca()])], { desde: '2026-01-01', hasta: '2026-01-31' }, new Date(2026, 1, 1))
    expect(c).toMatchObject({
      programadas: 0,
      realizadas: 1,
      porcentaje: null,
    })
  })

  it('no cuenta lo programado antes de que empiece la rutina', () => {
    const c = constancia([asignacion], [], { desde: '2025-12-01', hasta: '2026-01-04' }, new Date(2026, 0, 20))
    expect(c.programadas).toBe(0)
  })

  it('agrupa por mes con el jueves de cada semana', () => {
    const c = constancia([asignacion], [], { desde: '2026-01-05', hasta: '2026-06-30' }, new Date(2026, 6, 1))
    expect(c.agrupacion).toBe('mes')
    expect(c.tramos).toHaveLength(6)
    expect(c.tramos[0]!.desde).toBe('2026-01-05')
    // La semana del 26/1 tiene el jueves 29 en enero: va a enero.
    expect(c.tramos[0]!.hasta).toBe('2026-02-01')
    expect(c.programadas).toBe(c.tramos.reduce((t, x) => t + x.programadas, 0))
  })

  it('racha: semanas seguidas cumplidas; la semana en curso cuenta si va al día', () => {
    const hechas = ['2026-01-05', '2026-01-08', '2026-01-12', '2026-01-15', '2026-01-19', '2026-01-22', '2026-01-26'].map((f) =>
      sesion(f, [banca()]),
    )
    // Hoy martes 27/1: semanas del 12 y del 19 completas, y la del 26 al día. La del 5 también.
    expect(rachaSemanas([asignacion], hechas, new Date(2026, 0, 27))).toBe(4)
    // Si faltó el jueves 15, la racha arranca después.
    const conFalta = hechas.filter((s) => s.fecha !== '2026-01-15')
    expect(rachaSemanas([asignacion], conFalta, new Date(2026, 0, 27))).toBe(2)
    // Faltar lo de hoy no corta.
    expect(rachaSemanas([asignacion], hechas.slice(0, 6), new Date(2026, 0, 26, 9))).toBe(3)
    expect(rachaSemanas([], hechas, new Date(2026, 0, 27))).toBe(0)
  })
})

// ── Rendimiento ────────────────────────────────────────────────────────────

describe('rendimiento', () => {
  const sesiones = [
    sesion('2026-03-02', [
      {
        id: 'banca',
        series: [
          [10, 60],
          [8, 60],
          [8, 60, false],
        ],
      }, // 600 + 480
      { id: 'dominadas', conPeso: false, series: [[8, null]] }, // sin volumen, sí repeticiones
      { id: 'plancha', conPeso: false, medida: 'tiempo', series: [[40, null]] }, // ni volumen ni repeticiones
    ]),
    sesion('2026-03-09', [
      {
        id: 'banca',
        series: [
          [10, 62.5],
          [10, 62.5],
        ],
      },
    ]), // 1250
    sesion('2026-03-10', [{ id: 'remo', series: [[12, 20]] }], {
      diaId: 'otro',
      rutina: 'Otro',
    }), // 240
  ]

  it('volumen: carga × repeticiones de las series completadas con carga', () => {
    expect(totalesRendimiento(sesiones, todo)).toEqual({
      sesiones: 3,
      volumen: 1080 + 1250 + 240,
      repeticiones: 18 + 8 + 20 + 12,
      series: 3 + 2 + 1 + 1,
    })
    expect(totalesRendimiento(sesiones, todo, 'banca')).toMatchObject({
      volumen: 2330,
      repeticiones: 38,
      series: 4,
    })
  })

  it('sin series con carga, el volumen no se inventa', () => {
    const sinPeso = [sesion('2026-03-02', [{ id: 'dominadas', conPeso: false, series: [[8, null]] }])]
    expect(totalesRendimiento(sinPeso, todo).volumen).toBeNull()
  })

  it('por semana', () => {
    const r = rendimientoPorTramo(sesiones, {
      desde: '2026-03-02',
      hasta: '2026-03-15',
    })
    expect(r.agrupacion).toBe('semana')
    expect(r.tramos.map((t) => t.totales.volumen)).toEqual([1080, 1250 + 240])
  })

  it('compara sesiones del mismo día de rutina', () => {
    const c = comparacionesEquivalentes(sesiones, todo, 'volumen')
    expect(c).toHaveLength(1)
    expect(c[0]).toMatchObject({
      diaId: 'torso',
      anterior: { fecha: '2026-03-02', valor: 1080 },
      actual: { fecha: '2026-03-09', valor: 1250 },
    })
    expect(c[0]!.variacion.porcentaje).toBeCloseTo(15.74, 2)
  })
})

describe('recordsDelPeriodo', () => {
  const rango = { desde: '2026-03-01', hasta: '2026-03-31' }
  const banca = (fecha: string, kg: number) => sesion(fecha, [{ id: 'banca', nombre: 'Press de banca', series: [[10, kg]] }])

  it('un récord es superar la mejor marca de antes del período, con el día en que se logró', () => {
    const r = recordsDelPeriodo([banca('2026-02-10', 60), banca('2026-03-05', 55), banca('2026-03-20', 65), banca('2026-03-28', 65)], rango)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ nombre: 'Press de banca', valor: 65, anterior: 60, fecha: '2026-03-20', unidad: 'kg' })
  })

  it('sin registros anteriores al período no hay récord', () => {
    expect(recordsDelPeriodo([banca('2026-03-05', 55), banca('2026-03-20', 65)], rango)).toEqual([])
  })

  it('igualar la mejor marca no es récord', () => {
    expect(recordsDelPeriodo([banca('2026-02-10', 65), banca('2026-03-20', 65)], rango)).toEqual([])
  })

  it('el más nuevo primero', () => {
    const remo = (fecha: string, kg: number) => sesion(fecha, [{ id: 'remo', nombre: 'Remo', series: [[10, kg]] }])
    const r = recordsDelPeriodo([banca('2026-02-01', 50), remo('2026-02-01', 20), banca('2026-03-10', 55), remo('2026-03-25', 22)], rango)
    expect(r.map((x) => x.nombre)).toEqual(['Remo', 'Press de banca'])
  })
})
