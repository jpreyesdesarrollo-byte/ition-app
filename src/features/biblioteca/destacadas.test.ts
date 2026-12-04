import type { AsignacionRutina, EjercicioAsignado } from '@/domain/modelos'
import { claveFotoDeZona, cortasDelClub, enTuRutina } from './destacadas'

const item = (id: string, nombre: string): EjercicioAsignado => ({
  id,
  ejercicio: { id, nombre, claveFoto: null },
  orden: 1,
  series: 4,
  repeticionesMin: 8,
  repeticionesMax: 12,
  descansoSegundos: 90,
  cargaSugerida: null,
  unidadCarga: 'kg',
})

const rutina: AsignacionRutina = {
  id: 'a1',
  clienteId: 'c1',
  plantilla: {
    id: 'p1',
    nombre: 'Fuerza',
    descripcion: '',
    foto: null,
    dias: [
      { id: 'piernas', nombre: 'Piernas', enfoque: '', ejercicios: [item('e1', 'Sentadilla goblet')] },
      { id: 'torso', nombre: 'Torso', enfoque: '', ejercicios: [item('e2', 'Remo con mancuerna'), item('e3', 'Press de banca')] },
      { id: 'completo', nombre: 'Cuerpo completo', enfoque: '', ejercicios: [item('e4', 'Press de banca')] },
    ],
  },
  fechaInicio: '2026-01-05',
  fechaFin: null,
  estado: 'activa',
  calendario: [],
}

describe('cortasDelClub', () => {
  it('las de hasta 30 minutos, de la más corta a la más larga', () => {
    const s = [{ id: 'a', minutos: 45 }, { id: 'b', minutos: 20 }, { id: 'c', minutos: 30 }, { id: 'd', minutos: 15 }, { id: 'e', minutos: null }]
    expect(cortasDelClub(s).map((x) => x.id)).toEqual(['d', 'b', 'c'])
  })

  it('hasta seis', () => {
    const s = Array.from({ length: 9 }, (_, i) => ({ id: String(i), minutos: 10 + i }))
    expect(cortasDelClub(s)).toHaveLength(6)
  })
})

describe('claveFotoDeZona', () => {
  it('la foto del primer ejercicio de esa zona que tenga una', () => {
    const ej = [
      { grupo: 'cardio', media: null },
      { grupo: 'piernas', media: 'prensa' },
      { grupo: 'cardio', media: 'battle-ropes' },
    ]
    expect(claveFotoDeZona(ej, 'cardio')).toBe('battle-ropes')
    expect(claveFotoDeZona(ej, 'pecho')).toBeNull()
  })
})

describe('enTuRutina', () => {
  it('encuentra el ejercicio por nombre, sin tildes ni mayúsculas, en el primer día que lo tiene', () => {
    const r = enTuRutina(rutina, 'press de BANCA')
    expect(r).toMatchObject({ diaId: 'torso', diaNombre: 'Torso', numero: 2, total: 3 })
    expect(r?.item.id).toBe('e3')
  })

  it('si no está, null', () => {
    expect(enTuRutina(rutina, 'Battle ropes')).toBeNull()
  })
})
