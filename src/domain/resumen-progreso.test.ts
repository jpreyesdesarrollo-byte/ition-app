import type { SesionActiva } from './sesion-activa'
import { porSemana, resumenDelMes, semanaDeLaRutina, vezPasada } from './resumen-progreso'

let n = 0
function ses(fecha: string, extra: Partial<SesionActiva> = {}): SesionActiva {
  n++
  return {
    id: `s${n}`, clienteId: 'c', asignacionId: 'a', diaId: 'd', rutina: 'Torso', programa: 'P', fecha, estado: 'completada',
    ejercicioActual: 0, iniciadaEn: `${fecha}T10:00:00.000Z`, finalizadaEn: `${fecha}T10:45:00.000Z`, actualizadaEn: `${fecha}T10:45:00.000Z`,
    tiempoPausadoMs: 0, pausada: false, descanso: null, version: 1, ejercicios: [], ...extra,
  } as unknown as SesionActiva
}
const banca = (series: [number | null, number, string][]) => ({
  ejercicioAsignadoId: 'ea', ejercicioId: 'banca', nombre: 'Press de banca', claveFoto: null, medida: 'repeticiones', porLado: false,
  conPeso: true, unidadCarga: 'kg', objetivo: { series: 4, repeticionesMin: 8, repeticionesMax: 12, segundos: null }, descansoSegundos: 90,
  series: series.map(([carga, cantidad, estado], i) => ({ id: `x${i}`, numero: i + 1, carga, cantidad, estado, completadaEn: null })),
})

describe('la vez pasada', () => {
  it('toma la última sesión completada con ese ejercicio y respeta el número de serie', () => {
    const vieja = ses('2026-11-20', { ejercicios: [banca([[35, 10, 'completada']])] } as never)
    const nueva = ses('2026-11-27', { ejercicios: [banca([[40, 10, 'completada'], [40, 9, 'completada'], [40, 6, 'pendiente']])] } as never)
    const enCurso = ses('2026-12-04', { estado: 'en_curso', ejercicios: [banca([[50, 5, 'completada']])] } as never)
    expect(vezPasada([vieja, enCurso, nueva], 'banca')).toEqual([{ carga: 40, cantidad: 10 }, { carga: 40, cantidad: 9 }, null])
  })

  it('sin ese ejercicio en el historial no hay vez pasada', () => {
    expect(vezPasada([ses('2026-11-20')], 'banca')).toBeNull()
  })
})

describe('el resumen del mes', () => {
  const hoy = new Date(2026, 11, 20, 12)
  it('cuenta entrenamientos y minutos del mes y dice si es el mejor', () => {
    const h = [ses('2026-11-03'), ses('2026-12-02'), ses('2026-12-09'), ses('2026-12-15')]
    expect(resumenDelMes(h, hoy)).toEqual({ mes: 'diciembre', entrenamientos: 3, minutos: 135, mejorMes: true })
  })
  it('no es el mejor si un mes anterior tuvo más o si no hay meses anteriores', () => {
    expect(resumenDelMes([ses('2026-11-03'), ses('2026-11-05'), ses('2026-12-02')], hoy).mejorMes).toBe(false)
    expect(resumenDelMes([ses('2026-12-02')], hoy).mejorMes).toBe(false)
  })
})

describe('la semana y las semanas', () => {
  const jueves = new Date(2026, 11, 3, 12)
  it('marca los días con su rutina y con otra cosa, y hoy', () => {
    const s = semanaDeLaRutina([ses('2026-11-30'), ses('2026-12-01', { asignacionId: 'suelto:cardio' })], jueves)
    expect(s.map((d) => d.marca)).toEqual(['rutina', 'otra', null, null, null, null, null])
    expect(s[3]).toMatchObject({ fecha: '2026-12-03', hoy: true })
  })
  it('cuenta lo de la rutina por semana; la última es «Esta»', () => {
    const p = porSemana([ses('2026-11-24'), ses('2026-11-26'), ses('2026-12-01'), ses('2026-12-02', { asignacionId: 'suelto:x' })], jueves, 3)
    expect(p).toEqual([
      { lunes: '2026-11-16', etiqueta: '16/11', cantidad: 0 },
      { lunes: '2026-11-23', etiqueta: '23/11', cantidad: 2 },
      { lunes: '2026-11-30', etiqueta: 'Esta', cantidad: 1 },
    ])
  })
})
