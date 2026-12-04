import {
  promedioSemanal,
  agruparPorMes,
  entradasDelHistorial,
  fechaDeRealizacion,
  filtrarHistorial,
  programasDelHistorial,
  totalesDelHistorial,
} from './historial'
import type { EjercicioSesion, SesionActiva } from './sesion-activa'

function ejercicio(hechas: number, total = 3): EjercicioSesion {
  return {
    ejercicioAsignadoId: `ea${Math.random()}`,
    ejercicioId: 'e1',
    nombre: 'Press',
    claveFoto: null,
    medida: 'repeticiones',
    porLado: false,
    conPeso: true,
    unidadCarga: 'kg',
    objetivo: { series: total, repeticionesMin: 8, repeticionesMax: 12, segundos: null },
    descansoSegundos: 90,
    series: Array.from({ length: total }, (_, i) => ({
      id: `s${i}`,
      numero: i + 1,
      cantidad: 10,
      carga: 60,
      estado: i < hechas ? 'completada' : 'pendiente',
      completadaEn: null,
      editada: false,
    })),
  }
}

let n = 0
function sesion(fecha: string, extra: Partial<SesionActiva> = {}): SesionActiva {
  return {
    id: `s${++n}`,
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId: 'd1',
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha,
    // Hora local: el día real no depende del huso de quien corre la prueba.
    iniciadaEn: new Date(`${fecha}T18:00:00`).toISOString(),
    finalizadaEn: new Date(`${fecha}T19:00:00`).toISOString(),
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado: 'completada',
    ejercicios: [ejercicio(3), ejercicio(1), ejercicio(0)],
    version: 1,
    actualizadaEn: new Date(`${fecha}T19:00:00`).toISOString(),
    sincronizada: false,
    ...extra,
  }
}

describe('historial', () => {
  it('solo completadas, sin repetidas (vale la versión más nueva), de la más reciente a la más antigua', () => {
    const a = sesion('2026-11-02')
    const b = sesion('2026-11-09')
    const bNueva = { ...b, version: 3, programa: 'Fuerza 2' }
    const entradas = entradasDelHistorial([
      a,
      b,
      bNueva,
      sesion('2026-11-10', { estado: 'en_curso', finalizadaEn: null }),
      sesion('2026-11-11', { estado: 'abandonada' }),
    ])
    expect(entradas.map((e) => e.sesion.id)).toEqual([b.id, a.id])
    expect(entradas[0]!.programa).toBe('Fuerza 2')
  })

  it('la fecha es la de realización, no la programada', () => {
    // Programada el lunes 9, hecha el martes 10.
    const s = sesion('2026-11-09', {
      iniciadaEn: new Date('2026-11-10T08:00:00').toISOString(),
      finalizadaEn: new Date('2026-11-10T09:00:00').toISOString(),
    })
    expect(fechaDeRealizacion(s)).toBe('2026-11-10')
    expect(entradasDelHistorial([s])[0]!.fechaReal).toBe('2026-11-10')
  })

  it('duración real sin pausas y ejercicios con al menos una serie', () => {
    const [e] = entradasDelHistorial([sesion('2026-11-02', { tiempoPausadoMs: 10 * 60_000 })])
    expect(e!.duracionMs).toBe(50 * 60_000)
    expect(e!.ejercicios).toBe(2)
  })

  it('filtra por período y programa, y agrupa por mes', () => {
    const entradas = entradasDelHistorial([
      sesion('2026-09-30'),
      sesion('2026-10-05', { asignacionId: 'a2', programa: 'Movilidad' }),
      sesion('2026-10-20'),
      sesion('2026-11-02'),
    ])
    expect(programasDelHistorial(entradas)).toEqual([
      { id: 'a1', nombre: 'Fuerza' },
      { id: 'a2', nombre: 'Movilidad' },
    ])
    const octubreEnAdelante = filtrarHistorial(entradas, { desde: '2026-10-01', hasta: '2026-11-16' }, null)
    expect(agruparPorMes(octubreEnAdelante).map((g) => [g.mes, g.entradas.length])).toEqual([
      ['2026-11', 1],
      ['2026-10', 2],
    ])
    expect(filtrarHistorial(entradas, { desde: '2026-01-01', hasta: '2026-12-31' }, 'a2').map((e) => e.programa)).toEqual(['Movilidad'])
  })

  it('totales: completados y tiempo, sin inventar duraciones', () => {
    const entradas = entradasDelHistorial([sesion('2026-11-02'), sesion('2026-11-03', { finalizadaEn: null })])
    // La segunda no tiene fin: cuenta como completada pero no suma tiempo.
    expect(totalesDelHistorial(entradas)).toEqual({ completados: 2, tiempoMs: 60 * 60_000 })
  })
})

describe('promedioSemanal', () => {
  it('entrenamientos ÷ semanas del período (días ÷ 7, hacia arriba, mínimo 1)', () => {
    // 14 días = 2 semanas.
    expect(promedioSemanal(5, { desde: '2026-11-01', hasta: '2026-11-14' })).toBe(2.5)
    // 15 días = 3 semanas.
    expect(promedioSemanal(6, { desde: '2026-11-01', hasta: '2026-11-15' })).toBe(2)
    // Un solo día cuenta como una semana.
    expect(promedioSemanal(1, { desde: '2026-11-01', hasta: '2026-11-01' })).toBe(1)
    expect(promedioSemanal(0, { desde: '2026-11-01', hasta: '2026-11-30' })).toBe(0)
  })
})
