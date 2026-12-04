import type { EjercicioBiblioteca } from './modelos'
import { buscarRutinas, buscarEjercicios, normalizar, pasosDeTecnica } from './buscar'

const e = (nombre: string, grupo: string, extra: Partial<EjercicioBiblioteca> = {}): EjercicioBiblioteca => ({
  id: nombre, nombre, grupo, secundarios: null, equipo: 'mancuernas', nivel: 'inicial', tecnica: null, cuidado: null, media: 'x', video: null, ...extra,
})
const lista = [
  e('Curl de bíceps con mancuernas', 'brazos', { secundarios: 'antebrazo' }),
  e('Crunch', 'core', { equipo: 'peso_corporal' }),
  e('Puente de glúteos', 'gluteos', { equipo: 'peso_corporal', media: null }),
  e('Sentadilla goblet', 'piernas', { secundarios: 'glúteos y core' }),
  e('Jalón al pecho', 'espalda', { equipo: 'polea' }),
]

describe('buscar ejercicios', () => {
  it('sin tildes ni mayúsculas', () => {
    expect(normalizar('  Bíceps   CON ')).toBe('biceps con')
    expect(buscarEjercicios(lista, 'Biceps', {}).map((x) => x.nombre)).toEqual(['Curl de bíceps con mancuernas'])
    expect(buscarEjercicios(lista, 'bíceps', {}).map((x) => x.nombre)).toEqual(['Curl de bíceps con mancuernas'])
  })

  it('sinónimos: abdominales es core, cola es glúteos', () => {
    expect(buscarEjercicios(lista, 'ABDOMINALES', {}).map((x) => x.nombre)).toEqual(['Crunch'])
    expect(buscarEjercicios(lista, 'cola', {}).map((x) => x.nombre)).toContain('Puente de glúteos')
  })

  it('busca también en los músculos secundarios', () => {
    expect(buscarEjercicios(lista, 'antebrazo', {}).map((x) => x.nombre)).toEqual(['Curl de bíceps con mancuernas'])
  })

  it('sin texto devuelve todos; los filtros se suman', () => {
    expect(buscarEjercicios(lista, '', {})).toHaveLength(5)
    expect(buscarEjercicios(lista, '', { conVideo: true }).map((x) => x.nombre)).not.toContain('Puente de glúteos')
    expect(buscarEjercicios(lista, '', { equipo: 'sin_equipo' }).map((x) => x.nombre)).toEqual(['Crunch', 'Puente de glúteos'])
    expect(buscarEjercicios(lista, '', { zona: 'espalda' }).map((x) => x.nombre)).toEqual(['Jalón al pecho'])
  })
})

describe('la técnica en pasos', () => {
  it('parte por oraciones', () => {
    expect(pasosDeTecnica('Parado. Subí la barra. Bajá despacio.')).toEqual(['Parado.', 'Subí la barra.', 'Bajá despacio.'])
  })
  it('sin técnica no hay pasos', () => {
    expect(pasosDeTecnica(null)).toEqual([])
  })
})

describe('buscarRutinas', () => {
  const rutinas = [
    { id: 'a', nombre: 'Glúteos express', zonas: ['gluteos'] },
    { id: 'b', nombre: 'Core y cardio', zonas: ['core', 'cardio'] },
    { id: 'c', nombre: 'Brazos en sala', zonas: ['brazos'] },
  ] as unknown as Parameters<typeof buscarRutinas>[0]
  const ids = (q: string) => buscarRutinas(rutinas, q).map((r) => r.id)
  it('entiende sinónimos, mayúsculas y tildes', () => {
    expect(ids('cola')).toEqual(['a'])
    expect(ids('ABDOMINALES')).toEqual(['b'])
    expect(ids('abs')).toEqual(['b'])
    expect(ids('Tríceps')).toEqual(['c'])
    expect(ids('gluteos')).toEqual(['a'])
  })
  it('sin texto devuelve todas', () => {
    expect(ids('')).toEqual(['a', 'b', 'c'])
  })
})
