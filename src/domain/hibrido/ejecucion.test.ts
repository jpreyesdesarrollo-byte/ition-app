import { describe, expect, it } from 'vitest'
import { SesionNoDisponible } from '../sesion-activa'
import {
  aplicarEjecucion,
  crearEjecucion,
  desarrollarPlan,
  ponerAlDia,
  progresoEjecucion,
  restanteMs,
  tiempoTotalMs,
  type EjecucionHibrida,
  type ItemPaso,
} from './ejecucion'
import type { Bloque, SesionPlanificada } from './modelos'
import { MOVIMIENTOS_HIBRIDOS } from './movimientos'
import { duracionPlan, nuevoPlan, plantillaSimulacion, validarPlan } from './plan'
import { resumenPorBloque, tramosDeCarrera } from './seguimiento'

const GENERALES = [
  { id: 'g-goblet', nombre: 'Sentadilla goblet', tipo: 'fuerza' as const, unidad: 'repeticiones' as const, equipamiento: ['Kettlebell'], conCarga: true, origen: 'general' as const },
]
const MOVS = [...MOVIMIENTOS_HIBRIDOS, ...GENERALES]

let n = 0
const id = () => `id-${++n}`

/** La sesión de ejemplo: calentamiento, circuito de 4 rondas, fuerza y vuelta a la calma. */
function conditioning(): SesionPlanificada {
  const bloques: Bloque[] = [
    {
      id: 'b1',
      orden: 1,
      titulo: 'Calentamiento',
      tipo: 'warmup',
      duracionMinutos: 10,
      descripcion: '8 min de trote suave + movilidad',
      pasos: [
        { id: 'p1', movimientoId: 'hx-trote-suave', nombre: 'Trote suave', orden: 1, objetivo: { segundos: 480 } },
        { id: 'p2', movimientoId: 'hx-movilidad', nombre: 'Movilidad', orden: 2, objetivo: { segundos: 120 } },
      ],
    },
    {
      id: 'b2',
      orden: 2,
      titulo: 'Circuito principal',
      tipo: 'circuit',
      rondas: 4,
      descansoEntreRondasSegundos: 90,
      descansoTrasUltimaRonda: false,
      destacado: true,
      pasos: [
        { id: 'p3', movimientoId: 'hx-carrera', nombre: 'Carrera', orden: 1, objetivo: { metros: 500 } },
        { id: 'p4', movimientoId: 'hx-skierg', nombre: 'SkiErg', orden: 2, objetivo: { metros: 250 } },
        { id: 'p5', movimientoId: 'hx-wall-balls', nombre: 'Wall Balls', orden: 3, objetivo: { repeticiones: 20 } },
      ],
    },
    {
      id: 'b3',
      orden: 3,
      titulo: 'Fuerza complementaria',
      tipo: 'strength',
      pasos: [{ id: 'p6', movimientoId: 'g-goblet', nombre: 'Sentadilla goblet', orden: 1, objetivo: { series: 3, repeticiones: 12, cargaKg: 20 }, descansoSegundos: 60 }],
    },
    {
      id: 'b4',
      orden: 4,
      titulo: 'Vuelta a la calma',
      tipo: 'cooldown',
      duracionMinutos: 5,
      pasos: [{ id: 'p7', movimientoId: 'hx-caminata', nombre: 'Caminata', orden: 1, objetivo: { segundos: 300 } }],
    },
  ]
  return { ...nuevoPlan({ id: 'plan', entrenadorId: 'e', modalidad: 'mixed', ahora: new Date('2026-11-20T10:00:00') }), titulo: 'HYROX Conditioning', bloques }
}

const T0 = new Date('2026-11-26T08:00:00')
const mas = (s: number) => new Date(T0.getTime() + s * 1000)

function nueva(plan = conditioning()): EjecucionHibrida {
  return crearEjecucion({ id: 'x', clienteId: 'c', asignacionId: 'a', fecha: '2026-11-26', plan, movimientos: MOVS, ahora: T0 })
}

describe('desarrollarPlan', () => {
  it('repite el circuito 4 rondas y no agrega descanso después de la última', () => {
    const items = desarrollarPlan(conditioning(), MOVS).filter((i) => i.bloqueIndice === 1)
    const nombres = items.map((i) => (i.tipo === 'paso' ? `${i.nombre}@${i.ronda}` : i.tipo === 'descanso' ? `descanso@${i.ronda}` : 'amrap'))
    expect(nombres).toEqual([
      'Carrera@1', 'SkiErg@1', 'Wall Balls@1', 'descanso@1',
      'Carrera@2', 'SkiErg@2', 'Wall Balls@2', 'descanso@2',
      'Carrera@3', 'SkiErg@3', 'Wall Balls@3', 'descanso@3',
      'Carrera@4', 'SkiErg@4', 'Wall Balls@4',
    ])
    expect(items.filter((i) => i.tipo === 'descanso').every((i) => i.tipo === 'descanso' && i.segundos === 90)).toBe(true)
  })

  it('agrega el descanso final solo si se configura', () => {
    const plan = conditioning()
    plan.bloques[1] = { ...plan.bloques[1]!, descansoTrasUltimaRonda: true }
    const items = desarrollarPlan(plan, MOVS).filter((i) => i.bloqueIndice === 1)
    expect(items.at(-1)?.tipo).toBe('descanso')
  })

  it('combina el circuito con la fuerza tradicional: una entrada por serie y descanso entre series', () => {
    const items = desarrollarPlan(conditioning(), MOVS).filter((i) => i.bloqueIndice === 2)
    expect(items.map((i) => i.tipo)).toEqual(['paso', 'descanso', 'paso', 'descanso', 'paso'])
    const series = items.filter((i): i is ItemPaso => i.tipo === 'paso')
    expect(series.map((s) => [s.serie, s.series, s.objetivo.repeticiones, s.conCarga])).toEqual([
      [1, 3, 12, true],
      [2, 3, 12, true],
      [3, 3, 12, true],
    ])
  })

  it('intervalos: esfuerzo y recuperación alternados, sin recuperación al final', () => {
    const plan: SesionPlanificada = {
      ...conditioning(),
      bloques: [
        {
          id: 'iv',
          orden: 1,
          titulo: 'Intervalos',
          tipo: 'intervals',
          intervalo: { trabajoSegundos: 40, recuperacionSegundos: 20, repeticiones: 3 },
          pasos: [{ id: 'q', movimientoId: 'hx-remo', nombre: 'Remo ergómetro', orden: 1, objetivo: {} }],
        },
      ],
    }
    const items = desarrollarPlan(plan, MOVS)
    expect(items.map((i) => i.tipo)).toEqual(['paso', 'descanso', 'paso', 'descanso', 'paso'])
    expect(items[0]).toMatchObject({ cuentaRegresivaSegundos: 40, autoCompletar: true, medida: 'segundos' })
  })

  it('las claves son estables y únicas', () => {
    const a = desarrollarPlan(conditioning(), MOVS).map((i) => i.clave)
    const b = desarrollarPlan(conditioning(), MOVS).map((i) => i.clave)
    expect(a).toEqual(b)
    expect(new Set(a).size).toBe(a.length)
  })
})

describe('crearEjecucion', () => {
  it('no se crea una sesión de una fecha futura', () => {
    expect(() =>
      crearEjecucion({ id: 'x', clienteId: 'c', asignacionId: 'a', fecha: '2026-11-27', plan: conditioning(), movimientos: MOVS, ahora: T0 }),
    ).toThrow(SesionNoDisponible)
  })

  it('arranca el reloj del primer ítem', () => {
    const e = nueva()
    expect(e.relojes[e.items[0]!.clave]?.corriendoDesde).toBe(T0.toISOString())
    expect(restanteMs(e, mas(60))).toBe(420_000)
  })
})

describe('aplicarEjecucion', () => {
  /** Completa ítems hasta llegar al bloque pedido. */
  function hastaBloque(e: EjecucionHibrida, bloque: number, t: number) {
    while (e.items[e.indiceActual]!.bloqueIndice < bloque) e = aplicarEjecucion(e, { tipo: 'item.completar' }, mas(t))
    return e
  }

  it('cuenta rondas y descansos del circuito y entra al descanso con su cuenta regresiva', () => {
    let e = hastaBloque(nueva(), 1, 600)
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { segundos: 130 } }, mas(730))
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { segundos: 70 } }, mas(800))
    e = aplicarEjecucion(e, { tipo: 'item.completar' }, mas(860))
    const descanso = e.items[e.indiceActual]!
    expect(descanso).toMatchObject({ tipo: 'descanso', ronda: 1, segundos: 90 })
    expect(restanteMs(e, mas(900))).toBe(50_000)
    // El descanso se termina solo al cumplirse.
    e = ponerAlDia(e, mas(951))
    expect(e.items[e.indiceActual]).toMatchObject({ tipo: 'paso', nombre: 'Carrera', ronda: 2 })
    expect(resumenPorBloque(e)[1]).toMatchObject({ rondasCompletas: 1, rondasPlanificadas: 4 })
  })

  it('registra metros, repeticiones, kilos y tiempos sin mezclar unidades', () => {
    let e = hastaBloque(nueva(), 1, 600)
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { metros: 520, segundos: 125, ritmo: '4:00 /km' } }, mas(725))
    const carrera = e.resultados[e.items.find((i) => i.tipo === 'paso' && i.nombre === 'Carrera')!.clave]!
    expect(carrera).toMatchObject({ metros: 520, segundos: 125, ritmo: '4:00 /km', repeticiones: null, cargaKg: null })
    e = aplicarEjecucion(e, { tipo: 'item.completar' }, mas(800))
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { repeticiones: 18, cargaKg: 6 } }, mas(860))
    const wb = e.resultados[e.items.find((i) => i.tipo === 'paso' && i.nombre === 'Wall Balls')!.clave]!
    expect(wb).toMatchObject({ repeticiones: 18, cargaKg: 6, metros: null })
    expect(tramosDeCarrera(e)).toEqual([{ orden: 1, metros: 520, segundos: 125 }])
  })

  it('lo que se deja vacío toma el tiempo del reloj y el objetivo', () => {
    let e = hastaBloque(nueva(), 1, 600)
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { metros: null, segundos: null, ritmo: null } }, mas(742))
    const carrera = e.resultados[e.items.find((i) => i.tipo === 'paso' && i.nombre === 'Carrera')!.clave]!
    expect(carrera).toMatchObject({ metros: 500, segundos: 142 })
  })

  it('pausar y reanudar congela y retoma el reloj sin contar dos veces', () => {
    let e = nueva()
    e = aplicarEjecucion(e, { tipo: 'pausa.alternar' }, mas(100))
    expect(restanteMs(e, mas(5000))).toBe(380_000)
    e = aplicarEjecucion(e, { tipo: 'pausa.alternar' }, mas(400))
    expect(restanteMs(e, mas(410))).toBe(370_000)
    expect(tiempoTotalMs(e, mas(410))).toBe(110_000)
  })

  it('restaurar desde lo guardado da el mismo estado (sin duplicar rondas ni relojes)', () => {
    let e = hastaBloque(nueva(), 1, 600)
    e = aplicarEjecucion(e, { tipo: 'item.completar' }, mas(700))
    const guardada = JSON.parse(JSON.stringify(e)) as EjecucionHibrida
    const restaurada = ponerAlDia(guardada, mas(710))
    expect(restaurada.indiceActual).toBe(e.indiceActual)
    expect(restanteMs(restaurada, mas(710))).toBe(restanteMs(e, mas(710)))
    expect(progresoEjecucion(restaurada)).toEqual(progresoEjecucion(e))
  })

  it('un descanso cumplido con la app cerrada cuenta lo que duraba y se cierra una sola vez', () => {
    let e = hastaBloque(nueva(), 1, 600)
    for (let i = 0; i < 3; i++) e = aplicarEjecucion(e, { tipo: 'item.completar' }, mas(700 + i))
    const clave = e.items[e.indiceActual]!.clave
    e = ponerAlDia(e, mas(5000))
    expect(e.resultados[clave]).toMatchObject({ segundos: 90, omitido: false })
    const otraVez = ponerAlDia(e, mas(5001))
    expect(otraVez).toBe(e)
  })

  it('en pausa no se registra nada', () => {
    let e = nueva()
    e = aplicarEjecucion(e, { tipo: 'pausa.alternar' }, mas(10))
    expect(aplicarEjecucion(e, { tipo: 'item.completar' }, mas(20))).toBe(e)
  })

  it('al terminar solo cambian el cierre y la revisión', () => {
    let e = aplicarEjecucion(nueva(), { tipo: 'sesion.finalizar' }, mas(60))
    expect(aplicarEjecucion(e, { tipo: 'item.completar' }, mas(70))).toBe(e)
    e = aplicarEjecucion(e, { tipo: 'sesion.cierre', rpe: 14, notas: '  Bien  ' }, mas(80))
    expect(e).toMatchObject({ rpe: 10, notas: 'Bien' })
    e = aplicarEjecucion(e, { tipo: 'sesion.revisar', nota: 'Buen ritmo' }, mas(90))
    expect(e.revision?.nota).toBe('Buen ritmo')
    expect(e.fuente).toBe('entrenador')
  })
})

describe('plan', () => {
  it('valida lo que falta', () => {
    const plan = nuevoPlan({ id: 'p', entrenadorId: 'e', modalidad: 'hybrid', ahora: T0 })
    expect(validarPlan(plan).map((p) => p.mensaje)).toEqual(['Poné un título a la sesión.', 'Agregá al menos un bloque.'])
    expect(validarPlan(conditioning())).toEqual([])
  })

  it('estima la duración y lo dice', () => {
    const d = duracionPlan(conditioning(), MOVS)
    expect(d.estimada).toBe(true)
    expect(d.minutos).toBeGreaterThan(30)
  })

  it('la simulación alterna 8 tramos de carrera y 8 estaciones, sin cargas impuestas', () => {
    const plan = plantillaSimulacion({ id: 's', entrenadorId: 'e', nuevoId: id, ahora: T0 })
    const sim = plan.bloques[1]!
    expect(sim.pasos).toHaveLength(16)
    expect(sim.pasos.filter((p) => p.movimientoId === 'hx-carrera')).toHaveLength(8)
    expect(sim.pasos.every((p) => p.objetivo.cargaKg == null)).toBe(true)
    expect(sim.pasos[1]).toMatchObject({ movimientoId: 'hx-skierg', objetivo: { metros: 1000 } })
    expect(sim.pasos[15]).toMatchObject({ movimientoId: 'hx-wall-balls', objetivo: { repeticiones: 100 } })
    expect(validarPlan(plan)).toEqual([])
  })
})
