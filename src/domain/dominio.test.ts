import { aFechaISO } from '@/lib/fechas'
import { categoriaDeRutina, estimarDuracionMinutos } from './entrenamiento'
import type { AsignacionRutina, DiaEntrenamiento } from './modelos'
import { construirSemana, lunesDe } from './semana'

const dia: DiaEntrenamiento = {
  id: 'd1',
  nombre: 'Tren inferior',
  enfoque: 'Fuerza',
  ejercicios: [
    {
      id: 'a',
      ejercicio: { id: 'e1', nombre: 'Sentadilla' },
      orden: 1,
      series: 4,
      repeticionesMin: 8,
      repeticionesMax: 10,
      descansoSegundos: 90,
      cargaSugerida: null,
      unidadCarga: null,
    },
    {
      id: 'b',
      ejercicio: { id: 'e2', nombre: 'Peso muerto rumano' },
      orden: 2,
      series: 3,
      repeticionesMin: 10,
      repeticionesMax: 12,
      descansoSegundos: 75,
      cargaSugerida: null,
      unidadCarga: null,
    },
  ],
}

const asignacion: AsignacionRutina = {
  id: 'as1',
  clienteId: 'c1',
  plantilla: { id: 'p1', nombre: 'Fuerza base', descripcion: '', foto: null, dias: [dia] },
  fechaInicio: '2020-01-01',
  fechaFin: null,
  estado: 'activa',
  calendario: [
    { diaSemana: 1, diaId: 'd1' },
    { diaSemana: 3, diaId: 'd1' },
  ],
}

describe('estimarDuracionMinutos', () => {
  it('estima a partir de series, repeticiones y descansos, redondeado a 5', () => {
    // (4×9×4 + 3×90 + 60) + (3×11×4 + 2×75 + 60) = 474 + 342 = 816 s ≈ 13,6 min → 15
    expect(estimarDuracionMinutos(dia)).toBe(15)
  })
  it('un día sin ejercicios no dura nada', () => expect(estimarDuracionMinutos({ ejercicios: [] })).toBe(0))
})

describe('construirSemana', () => {
  // Miércoles 11/11/2026 a media mañana.
  const hoy = new Date(2026, 10, 11, 10, 0)

  it('va de lunes a domingo', () => {
    const semana = construirSemana(hoy, [asignacion], new Set())
    expect(semana).toHaveLength(7)
    expect(semana[0]?.fecha).toBe(aFechaISO(lunesDe(hoy)))
    expect(semana[0]?.diaSemana).toBe(1)
    expect(semana[6]?.diaSemana).toBe(7)
  })

  it('marca completados, pendientes del pasado, programados y descansos', () => {
    const semana = construirSemana(hoy, [asignacion], new Set())
    expect(semana[0]?.estado).toBe('no_realizado') // lunes, ya pasó
    expect(semana[1]?.estado).toBe('descanso')
    expect(semana[2]?.estado).toBe('programado') // hoy
    expect(semana[2]?.esHoy).toBe(true)

    const conLunes = construirSemana(hoy, [asignacion], new Set(['2026-11-09']))
    expect(conLunes[0]?.estado).toBe('completado')
  })

  it('una sesión empezada y sin terminar queda en curso', () => {
    const semana = construirSemana(hoy, [asignacion], new Set(), new Set(['2026-11-11']))
    expect(semana[2]?.estado).toBe('en_curso')
    const completada = construirSemana(hoy, [asignacion], new Set(['2026-11-11']), new Set(['2026-11-11']))
    expect(completada[2]?.estado).toBe('completado')
  })

  it('un programa pausado no programa nada desde hoy; lo que ya pasó se respeta', () => {
    const pausada = { ...asignacion, estado: 'pausada' as const }
    const semana = construirSemana(hoy, [pausada], new Set(['2026-11-09']))
    expect(semana[0]?.estado).toBe('completado') // lunes, cuando estaba en marcha
    expect(semana[2]?.estado).toBe('descanso') // hoy
    expect(semana.slice(2).every((d) => d.estado === 'descanso')).toBe(true)
  })

  it('un programa finalizado no programa nada desde hoy; por empezar, nada antes de su inicio', () => {
    const finalizada = { ...asignacion, estado: 'finalizada' as const }
    expect(construirSemana(hoy, [finalizada], new Set())[0]?.estado).toBe('no_realizado')
    expect(
      construirSemana(hoy, [finalizada], new Set())
        .slice(2)
        .every((d) => d.estado === 'descanso'),
    ).toBe(true)
    const vencida = { ...asignacion, fechaFin: '2026-11-10' }
    expect(construirSemana(hoy, [vencida], new Set())[2]?.estado).toBe('descanso')
    const futura = { ...asignacion, fechaInicio: '2027-01-01' }
    expect(construirSemana(hoy, [futura], new Set()).every((d) => d.estado === 'descanso')).toBe(true)
  })
})

describe('categoriaDeRutina', () => {
  it('una rutina toma la categoría de sus días solo si todos coinciden', () => {
    const d = (categoria: 'movilidad' | 'fuerza-tren-inferior' | null) => ({ ...dia, categoria })
    expect(categoriaDeRutina({ dias: [d('movilidad')] })).toBe('movilidad')
    expect(categoriaDeRutina({ dias: [d('movilidad'), d('movilidad')] })).toBe('movilidad')
    expect(categoriaDeRutina({ dias: [d('fuerza-tren-inferior'), d(null)] })).toBeNull()
    expect(categoriaDeRutina({ dias: [] })).toBeNull()
  })
})
