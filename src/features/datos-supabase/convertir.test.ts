import { describe, expect, it } from 'vitest'
import type { SesionActiva } from '@/domain/sesion-activa'
import { asignacionDeMiApp, datosDelSocio, datosParaRegistrar, sesionDeServidor, type FilaSesion, type MiApp } from './convertir'

const rutina: NonNullable<MiApp['rutina']> = {
  id: 'r1',
  asignacion_id: 'a1',
  desde: '2026-12-01',
  hasta: null,
  nombre: 'Fuerza 3 días',
  objetivo: 'Fuerza',
  nivel: 'intermedio',
  minutos: 50,
  notas: null,
  elegida_por_socio: false,
  seguimiento: 'dias_fijos',
  dias: [
    { semana: 1, dia: 2, nombre: 'Tren superior', dia_semana: 3, items: [{ ejercicio: 'Press banca', grupo: 'pecho', equipo: 'barra', media: null, series: 4, reps: '8-10', descanso: 90, nota: null }] },
    { semana: 1, dia: 1, nombre: 'Piernas', dia_semana: 1, items: [{ ejercicio: 'Sentadilla', grupo: 'piernas', equipo: 'barra', media: 'sentadilla', series: 3, reps: '10', descanso: null, nota: null }] },
    { semana: 2, dia: 1, nombre: 'Piernas B', dia_semana: null, items: [] },
  ],
}

describe('asignacionDeMiApp', () => {
  it('arma la asignación con el id de la base, los días de la semana 1 en orden y el calendario', () => {
    const a = asignacionDeMiApp(rutina, 'socio-1')
    expect(a.id).toBe('a1')
    expect(a.clienteId).toBe('socio-1')
    expect(a.fechaInicio).toBe('2026-12-01')
    expect(a.origen).toBe('profe')
    expect(a.seguimiento).toBe('dias_fijos')
    expect(a.plantilla.id).toBe('r1')
    expect(a.plantilla.dias.map((d) => d.id)).toEqual(['r1-d1', 'r1-d2'])
    expect(a.calendario).toEqual([
      { diaSemana: 3, diaId: 'r1-d2' },
      { diaSemana: 1, diaId: 'r1-d1' },
    ])
  })

  it('el plan que eligió el socio va en orden y sin calendario', () => {
    const a = asignacionDeMiApp({ ...rutina, elegida_por_socio: true, seguimiento: undefined }, 'socio-1')
    expect(a.origen).toBe('socio')
    expect(a.seguimiento).toBe('orden')
    expect(a.calendario).toEqual([])
  })
})

const fila: FilaSesion = {
  id: 's-servidor',
  clave: 'clave-del-celular',
  at: '2026-12-20T21:00:00Z',
  fecha: '2026-12-20',
  minutos: 45,
  estado: 'completed',
  tipo: 'plan',
  rutina_id: 'r1',
  asignacion_id: 'a1',
  semana: 1,
  dia: 2,
  dia_nombre: 'Tren superior',
  rutina: 'Fuerza 3 días',
  rpe: 8,
  items: [
    { ejercicio: 'Press banca', medida: 'repeticiones', series: [{ reps: 10, kg: 40 }, { reps: 8, kg: 42.5 }] },
    { ejercicio: 'Plancha', medida: 'tiempo', series: [{ reps: 0, kg: null, seg: 45 }] },
  ],
}

describe('sesionDeServidor', () => {
  it('usa la clave del celular como id, así no se duplica con la copia local', () => {
    const s = sesionDeServidor(fila, 'socio-1')
    expect(s.id).toBe('clave-del-celular')
    expect(s.version).toBe(0)
    expect(s.sincronizada).toBe(true)
    expect(s.estado).toBe('completada')
  })

  it('arma el día, la fecha, la duración y las series', () => {
    const s = sesionDeServidor(fila, 'socio-1')
    expect(s.asignacionId).toBe('a1')
    expect(s.diaId).toBe('r1-d2')
    expect(s.fecha).toBe('2026-12-20')
    expect(s.rutina).toBe('Tren superior')
    expect(s.finalizadaEn).toBe('2026-12-20T21:00:00.000Z')
    expect(s.iniciadaEn).toBe('2026-12-20T20:15:00.000Z')
    expect(s.ejercicios[0]!.series.map((x) => [x.cantidad, x.carga])).toEqual([[10, 40], [8, 42.5]])
    expect(s.ejercicios[0]!.conPeso).toBe(true)
    expect(s.ejercicios[1]!.medida).toBe('tiempo')
    expect(s.ejercicios[1]!.series[0]!.cantidad).toBe(45)
    expect(s.ejercicios[1]!.conPeso).toBe(false)
    expect(s.sensacion).toBe('exigente')
  })

  it('un suelto lleva el id de suelto y la sesión del equipo sin clave usa el id de la base', () => {
    const s = sesionDeServidor({ ...fila, clave: null, tipo: 'suelto', asignacion_id: null, rutina_id: 'x9', dia: 1 }, 'socio-1')
    expect(s.id).toBe('s-servidor')
    expect(s.asignacionId).toBe('suelto:x9')
    expect(s.diaId).toBe('x9-d1')
  })
})

function sesion(extra: Partial<SesionActiva> = {}): SesionActiva {
  return {
    id: '11111111-2222-4333-8444-555555555555',
    clienteId: 'socio-1',
    asignacionId: 'a1',
    diaId: 'r1-d2',
    rutina: 'Tren superior',
    programa: 'Fuerza 3 días',
    fecha: '2026-12-22',
    iniciadaEn: '2026-12-22T20:00:00.000Z',
    finalizadaEn: '2026-12-22T20:52:00.000Z',
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 120_000,
    descanso: null,
    estado: 'completada',
    sensacion: 'moderado',
    ejercicios: [
      {
        ejercicioAsignadoId: 'r1-d2-e1',
        ejercicioId: 'press',
        nombre: 'Press banca',
        claveFoto: null,
        medida: 'repeticiones',
        porLado: false,
        conPeso: true,
        unidadCarga: 'kg',
        objetivo: { series: 2, repeticionesMin: 8, repeticionesMax: 10, segundos: null },
        descansoSegundos: 90,
        series: [
          { id: 'x1', numero: 1, cantidad: 10, carga: 40, estado: 'completada', completadaEn: '2026-12-22T20:10:00.000Z', editada: false },
          { id: 'x2', numero: 2, cantidad: 10, carga: 40, estado: 'pendiente', completadaEn: null, editada: false },
        ],
      },
      {
        ejercicioAsignadoId: 'r1-d2-e2',
        ejercicioId: 'plancha',
        nombre: 'Plancha',
        claveFoto: null,
        medida: 'tiempo',
        porLado: false,
        conPeso: false,
        unidadCarga: 'kg',
        objetivo: { series: 1, repeticionesMin: 1, repeticionesMax: 1, segundos: 300 },
        descansoSegundos: 60,
        series: [{ id: 'x3', numero: 1, cantidad: 300, carga: null, estado: 'completada', completadaEn: '2026-12-22T20:40:00.000Z', editada: false }],
      },
    ],
    version: 9,
    actualizadaEn: '2026-12-22T20:52:00.000Z',
    sincronizada: false,
    ...extra,
  }
}

describe('datosParaRegistrar', () => {
  it('manda la clave, el día, la duración sin las pausas, el esfuerzo y solo las series hechas', () => {
    const d = datosParaRegistrar(sesion())
    expect(d).toMatchObject({
      clave: '11111111-2222-4333-8444-555555555555',
      fecha: '2026-12-22T20:52:00.000Z',
      estado: 'partial',
      minutos: 50,
      rpe: 6,
      semana: 1,
      dia: 2,
      dia_nombre: 'Tren superior',
    })
    expect(d.items).toEqual([
      { ejercicio: 'Press banca', medida: 'repeticiones', series: [{ reps: 10, kg: 40 }] },
      { ejercicio: 'Plancha', medida: 'tiempo', series: [{ reps: 0, kg: null, seg: 300 }] },
    ])
    expect(d).not.toHaveProperty('suelto')
  })

  it('con todo hecho es completa; un suelto manda su id y no el día', () => {
    const toda = sesion({ asignacionId: 'suelto:x9', diaId: 'x9-d1' })
    toda.ejercicios[0]!.series[1]!.estado = 'completada'
    const d = datosParaRegistrar(toda)
    expect(d.estado).toBe('completed')
    expect(d.suelto).toBe('x9')
    expect(d.semana).toBeNull()
    expect(d.dia).toBeNull()
  })

  it('ajusta a lo que acepta la base: duración de 1 a 300 min, hasta 200 repeticiones y 500 kg', () => {
    const s = sesion({ finalizadaEn: '2026-12-22T20:00:10.000Z', tiempoPausadoMs: 0 })
    s.ejercicios[0]!.series[0] = { ...s.ejercicios[0]!.series[0]!, cantidad: 999, carga: 900 }
    const d = datosParaRegistrar(s)
    expect(d.minutos).toBe(1)
    expect(d.items[0]!.series[0]).toEqual({ reps: 200, kg: 500 })
  })
})

describe('datosDelSocio', () => {
  it('saca nombre, número, plan, profe y vencimiento de la cuota', () => {
    const d = datosDelSocio({
      gimnasio: 'ITION',
      socio: { id: 'm1', nombre: 'Lucía', apellido: 'Pérez', numero: 173, estado: 'active', entrenador: 'Diego' },
      plan: { nombre: 'Libre mensual', vence: '2027-01-08', estado: 'al_dia' },
      rutina: null,
      catalogo: null,
      ejercicios: null,
      qr: { disponible: true, motivo: null },
    })
    expect(d).toEqual({ nombre: 'Lucía Pérez', numero: '173', plan: 'Libre mensual', entrenador: 'Diego', cuotaVence: '2027-01-08', activo: true, qrDisponible: true, motivoQr: null })
  })
})
