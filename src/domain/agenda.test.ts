import { agendaDeEntrenamientos, entrenamientoDestacado, proximosEntrenamientos, situacionDeEntrenamientos } from './agenda'
import type { AsignacionRutina, DiaEntrenamiento } from './modelos'
import type { SesionActiva } from './sesion-activa'

const dia = (id: string): DiaEntrenamiento => ({ id, nombre: id, enfoque: '', ejercicios: [] })

/** Lunes (superior), miércoles (inferior) y viernes (completo), sin fin. */
const fuerza: AsignacionRutina = {
  id: 'a1',
  clienteId: 'c1',
  plantilla: { id: 'p1', nombre: 'Fuerza', descripcion: '', foto: null, dias: [dia('superior'), dia('inferior'), dia('completo')] },
  fechaInicio: '2026-11-02',
  fechaFin: null,
  estado: 'activa',
  calendario: [
    { diaSemana: 1, diaId: 'superior' },
    { diaSemana: 3, diaId: 'inferior' },
    { diaSemana: 5, diaId: 'completo' },
  ],
}
/** Otro programa: lunes y sábados. */
const movilidad: AsignacionRutina = {
  ...fuerza,
  id: 'a2',
  plantilla: { ...fuerza.plantilla, id: 'p2', nombre: 'Movilidad', dias: [dia('movilidad')] },
  calendario: [
    { diaSemana: 1, diaId: 'movilidad' },
    { diaSemana: 6, diaId: 'movilidad' },
  ],
}

let n = 0
function sesion(
  fecha: string,
  diaId: string,
  estado: SesionActiva['estado'],
  asignacionId = 'a1',
  actualizadaEn = `${fecha}T11:00:00Z`,
): SesionActiva {
  return {
    id: `s${++n}`,
    clienteId: 'c1',
    asignacionId,
    diaId,
    rutina: diaId,
    programa: 'x',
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
    actualizadaEn,
    sincronizada: false,
  }
}

// Lunes 16/11/2026 a la mañana.
const lunes = new Date(2026, 10, 16, 9)

describe('agenda de entrenamientos', () => {
  it('lo que toca de hoy en adelante, en orden, con el estado de cada sesión', () => {
    const agenda = agendaDeEntrenamientos([fuerza], [], lunes, 7)
    expect(agenda.map((e) => [e.fecha, e.dia.id, e.estado])).toEqual([
      ['2026-11-16', 'superior', 'pendiente'],
      ['2026-11-18', 'inferior', 'programado'],
      ['2026-11-20', 'completo', 'programado'],
    ])
    // Nada de días anteriores a hoy.
    expect(agenda.every((e) => e.fecha >= '2026-11-16')).toBe(true)
  })

  it('el estado sale de la sesión registrada de ese programa, rutina y fecha', () => {
    const enCurso = sesion('2026-11-16', 'superior', 'en_curso')
    expect(agendaDeEntrenamientos([fuerza], [enCurso], lunes, 1)[0]).toMatchObject({ estado: 'en_curso', sesion: enCurso })
    const hecha = sesion('2026-11-16', 'superior', 'completada')
    expect(agendaDeEntrenamientos([fuerza], [hecha], lunes, 1)[0]).toMatchObject({ estado: 'completado', sesion: hecha })
    // Una sesión de otro programa el mismo día no cuenta.
    expect(agendaDeEntrenamientos([fuerza], [sesion('2026-11-16', 'superior', 'completada', 'a2')], lunes, 1)[0]!.estado).toBe('pendiente')
  })

  it('varios programas y varias sesiones el mismo día, sin perder ninguna', () => {
    const agenda = agendaDeEntrenamientos([fuerza, movilidad], [], lunes, 7)
    expect(agenda.map((e) => `${e.fecha} ${e.asignacion.id}`)).toEqual([
      '2026-11-16 a1',
      '2026-11-16 a2',
      '2026-11-18 a1',
      '2026-11-20 a1',
      '2026-11-21 a2',
    ])
    expect(new Set(agenda.map((e) => e.id)).size).toBe(agenda.length)
  })

  it('respeta la vigencia: un programa pausado o finalizado no agenda nada', () => {
    expect(agendaDeEntrenamientos([{ ...fuerza, estado: 'pausada' }], [], lunes)).toEqual([])
    expect(agendaDeEntrenamientos([{ ...fuerza, estado: 'finalizada' }], [], lunes)).toEqual([])
    expect(agendaDeEntrenamientos([{ ...fuerza, fechaFin: '2026-11-15' }], [], lunes)).toEqual([])
    // Por empezar: desde su inicio.
    const futura = agendaDeEntrenamientos([{ ...fuerza, fechaInicio: '2026-11-25' }], [], lunes)
    expect(futura[0]).toMatchObject({ fecha: '2026-11-25', estado: 'programado' })
  })
})

describe('entrenamiento destacado', () => {
  it('1: la sesión en curso, aunque sea de otro día', () => {
    const ayer = sesion('2026-11-14', 'completo', 'en_curso')
    const agenda = agendaDeEntrenamientos([fuerza], [ayer], lunes)
    expect(entrenamientoDestacado(agenda, [fuerza], [ayer], lunes)).toMatchObject({ fecha: '2026-11-14', estado: 'en_curso', sesion: ayer })
  })

  it('2: el pendiente de hoy; 3: el próximo programado', () => {
    const agenda = agendaDeEntrenamientos([fuerza], [], lunes)
    expect(entrenamientoDestacado(agenda, [fuerza], [], lunes)).toMatchObject({ fecha: '2026-11-16', estado: 'pendiente' })
    const hecha = sesion('2026-11-16', 'superior', 'completada')
    const conHoyHecho = agendaDeEntrenamientos([fuerza], [hecha], lunes)
    expect(entrenamientoDestacado(conHoyHecho, [fuerza], [hecha], lunes)).toMatchObject({ fecha: '2026-11-18', estado: 'programado' })
  })

  it('la lista de próximos no repite el destacado y abarca una semana', () => {
    const agenda = agendaDeEntrenamientos([fuerza, movilidad], [], lunes)
    const destacado = entrenamientoDestacado(agenda, [fuerza, movilidad], [], lunes)
    const proximos = proximosEntrenamientos(agenda, destacado, lunes)
    expect(proximos.some((e) => e.id === destacado!.id)).toBe(false)
    expect(proximos.map((e) => `${e.fecha} ${e.asignacion.id}`)).toEqual([
      '2026-11-16 a2',
      '2026-11-18 a1',
      '2026-11-20 a1',
      '2026-11-21 a2',
    ])
  })
})

describe('situación sin nada para destacar', () => {
  const nada = (asignaciones: AsignacionRutina[]) => situacionDeEntrenamientos(asignaciones, null, lunes)
  it('sin programa, pausado, finalizado o sin próximos', () => {
    expect(nada([])).toBe('sin_programa')
    expect(nada([{ ...fuerza, estado: 'pausada' }])).toBe('pausado')
    expect(
      nada([
        { ...fuerza, estado: 'pausada' },
        { ...movilidad, estado: 'finalizada' },
      ]),
    ).toBe('pausado')
    expect(nada([{ ...fuerza, estado: 'finalizada' }])).toBe('finalizado')
    expect(nada([{ ...fuerza, fechaInicio: '2027-03-01' }])).toBe('sin_proximos')
  })
})
