import { ASIGNACIONES_DEMO } from '@/demo/datos'
import type { AsignacionRutina } from '@/domain/modelos'
import { crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import { cifrasDeInicio, heroDeInicio } from '@/features/inicio/hero'

const fuerza = ASIGNACIONES_DEMO[0]! // en orden: Piernas, Torso, Cuerpo completo
const dia = (n: string) => fuerza.plantilla.dias.find((d) => d.nombre === n)!
const jueves = new Date(2026, 11, 3, 12)

function sesion(asignacionId: string, nombre: string, fecha: string, estado: SesionActiva['estado'] = 'completada', extra: Partial<SesionActiva> = {}): SesionActiva {
  const d = dia(nombre)
  const s = crearSesion({ id: `s-${nombre}-${fecha}-${asignacionId}`, clienteId: fuerza.clienteId, asignacionId, diaId: d.id, rutina: d.nombre, programa: 'x', fecha, ejercicios: d.ejercicios, ahora: new Date(`${fecha}T18:00:00`), nuevoId: () => crypto.randomUUID() })
  return { ...s, estado, ...(estado === 'completada' ? { finalizadaEn: `${fecha}T18:48:00.000Z`, iniciadaEn: `${fecha}T18:00:00.000Z` } : {}), ...extra }
}

describe('lo que va en la foto de Inicio', () => {
  const base = { asignaciones: [fuerza], hoy: jueves }

  it('le toca: el día que sigue en orden, con su número', () => {
    const h = heroDeInicio({ ...base, historial: [sesion(fuerza.id, 'Piernas', '2026-11-30')], deHoy: [] })
    expect(h).toMatchObject({ tipo: 'toca', numero: 2, total: 3, enOrden: true, propio: false })
    expect(h.tipo === 'toca' && h.dia.nombre).toBe('Torso')
  })

  it('en curso gana sobre todo lo demás y dice por qué ejercicio va', () => {
    const curso = { ...sesion(fuerza.id, 'Torso', '2026-12-03', 'en_curso'), ejercicioActual: 2 }
    const h = heroDeInicio({ ...base, historial: [], deHoy: [curso] })
    expect(h).toMatchObject({ tipo: 'curso', ejercicio: 3, total: curso.ejercicios.length })
  })

  it('ya entrenó: el resumen de hoy y el próximo de la rutina', () => {
    const hecha = sesion(fuerza.id, 'Piernas', '2026-12-03')
    const h = heroDeInicio({ ...base, historial: [hecha], deHoy: [hecha] })
    expect(h).toMatchObject({ tipo: 'hecho', minutos: 48 })
    expect(h.tipo === 'hecho' && h.proximo?.dia.nombre).toBe('Torso')
  })

  it('hizo otra cosa: un suelto no mueve el próximo', () => {
    const otra = sesion('suelto:suelto-cardio-30', 'Piernas', '2026-12-03')
    const h = heroDeInicio({ ...base, historial: [], deHoy: [otra] })
    expect(h.tipo).toBe('suelto')
    expect(h.tipo === 'suelto' && h.proximo?.dia.nombre).toBe('Piernas')
  })

  it('días fijos y hoy no toca: descanso con el próximo y su fecha', () => {
    const fija = { ...fuerza, seguimiento: 'dias_fijos' as const }
    const h = heroDeInicio({ asignaciones: [fija], historial: [], deHoy: [], hoy: jueves })
    expect(h.tipo).toBe('descanso')
    expect(h.tipo === 'descanso' && [h.proximo?.dia.nombre, h.proximo?.fecha]).toEqual(['Cuerpo completo', '2026-12-04'])
  })

  it('días fijos y hoy toca: le toca', () => {
    const fija = { ...fuerza, seguimiento: 'dias_fijos' as const }
    expect(heroDeInicio({ asignaciones: [fija], historial: [], deHoy: [], hoy: new Date(2026, 11, 2, 12) }).tipo).toBe('toca')
  })

  it('el plan que eligió el socio va siempre en orden, aunque traiga días de la semana', () => {
    const { seguimiento: _sinSeguimiento, ...resto } = fuerza
    const propio: AsignacionRutina = { ...resto, id: 'propio-x', origen: 'socio' }
    const h = heroDeInicio({ asignaciones: [propio], historial: [sesion('propio-x', 'Piernas', '2026-12-02')], deHoy: [], hoy: jueves })
    expect(h).toMatchObject({ tipo: 'toca', numero: 2, enOrden: true, propio: true })
  })

  it('sin rutina y con la rutina del profe terminada', () => {
    expect(heroDeInicio({ asignaciones: [], historial: [], deHoy: [], hoy: jueves }).tipo).toBe('sin_rutina')
    const vieja: AsignacionRutina = { ...fuerza, fechaInicio: '2026-09-01', fechaFin: '2026-11-20' }
    const h = heroDeInicio({ asignaciones: [vieja], historial: [sesion(fuerza.id, 'Piernas', '2026-11-10'), sesion(fuerza.id, 'Torso', '2026-11-12')], deHoy: [], hoy: jueves })
    expect(h).toMatchObject({ tipo: 'terminada', entrenamientos: 2 })
  })
})

describe('las cifras de Inicio', () => {
  it('esta semana cuenta lo de la rutina sobre su meta; sin racha no hay número', () => {
    const c = cifrasDeInicio({ asignaciones: [fuerza], historial: [sesion(fuerza.id, 'Piernas', '2026-11-30'), sesion('suelto:x', 'Torso', '2026-12-01')], hoy: jueves })
    expect(c.estaSemana).toEqual({ hechos: 1, meta: 3 })
  })

  it('sin rutina: los entrenos de la semana, sin meta, y «—» en seguidas', () => {
    const c = cifrasDeInicio({ asignaciones: [], historial: [], hoy: jueves })
    expect(c).toEqual({ estaSemana: { hechos: 0, meta: null }, seguidas: null })
  })
})
