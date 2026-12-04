import { CLIENTE_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import catalogo from '@/demo/catalogo.json'
import { esSuelto, idDeSuelto, medidaDeReps, plantillaDeCatalogo, type ItemCatalogo } from '@/features/catalogo/convertir'

describe('las repeticiones del catálogo', () => {
  it('un rango o un número', () => {
    expect(medidaDeReps('8-12')).toEqual({ medida: 'repeticiones', repeticionesMin: 8, repeticionesMax: 12, duracionSegundos: null, porLado: false })
    expect(medidaDeReps('15')).toEqual({ medida: 'repeticiones', repeticionesMin: 15, repeticionesMax: 15, duracionSegundos: null, porLado: false })
  })
  it('por lado', () => {
    expect(medidaDeReps('10 por lado')).toMatchObject({ repeticionesMin: 10, repeticionesMax: 10, porLado: true })
  })
  it('por tiempo, en segundos o minutos', () => {
    expect(medidaDeReps('30 s')).toMatchObject({ medida: 'tiempo', duracionSegundos: 30 })
    expect(medidaDeReps('12 min')).toMatchObject({ medida: 'tiempo', duracionSegundos: 720 })
    expect(medidaDeReps('20 s por lado')).toMatchObject({ medida: 'tiempo', duracionSegundos: 20, porLado: true })
  })
})

describe('un plan del catálogo como rutina de la app', () => {
  const planes = catalogo.planes as ItemCatalogo[]
  const torso = planes.find((p) => p.nombre === 'Torso y pierna')!
  const r = plantillaDeCatalogo(torso)

  it('trae sus días con ids estables y los ejercicios en orden', () => {
    expect(r.id).toBe(torso.id)
    expect(r.dias.map((d) => d.nombre)).toEqual(['Torso A', 'Pierna A', 'Torso B', 'Pierna B'])
    expect(plantillaDeCatalogo(torso).dias[0]!.id).toBe(r.dias[0]!.id)
    expect(r.dias[0]!.ejercicios[0]).toMatchObject({ orden: 1, series: 4, repeticionesMin: 6, repeticionesMax: 8, descansoSegundos: 150 })
  })

  it('usa la foto y el video de la biblioteca', () => {
    expect(r.dias[0]!.ejercicios[0]!.ejercicio).toMatchObject({ nombre: 'Press de banca', claveFoto: 'press-banca' })
  })

  it('el peso corporal y el cardio no piden carga', () => {
    const core = plantillaDeCatalogo((catalogo.sueltos as ItemCatalogo[]).find((s) => s.nombre === 'Core 15 min')!)
    expect(core.dias[0]!.ejercicios.every((e) => e.conPeso === false)).toBe(true)
    expect(r.dias[0]!.ejercicios[0]!.conPeso).toBe(true)
  })

  it('cada día tiene una categoría para su foto', () => {
    expect(r.dias.map((d) => d.categoria)).toEqual(['fuerza-tren-superior', 'fuerza-tren-inferior', 'fuerza-tren-superior', 'fuerza-tren-inferior'])
    const mov = plantillaDeCatalogo((catalogo.sueltos as ItemCatalogo[]).find((s) => s.nombre === 'Movilidad y estiramiento')!)
    expect(mov.dias[0]!.categoria).toBe('movilidad')
  })
})

describe('los entrenamientos sueltos', () => {
  it('se reconocen por su id de asignación', () => {
    expect(idDeSuelto('suelto-cardio-30')).toBe('suelto:suelto-cardio-30')
    expect(esSuelto('suelto:suelto-cardio-30')).toBe(true)
    expect(esSuelto('demo-asignacion-fuerza')).toBe(false)
  })
})

describe('el plan que elige el socio (demo)', () => {
  it('queda con su versión aunque el catálogo cambie o lo saquen', async () => {
    window.localStorage.clear()
    const a = crearRepositoriosDemo({ sinRutina: true })
    await a.catalogo.elegirPlan(CLIENTE_DEMO.id, 'plan-3-empuje-tiron-piernas')
    const b = crearRepositoriosDemo({ sinRutina: true, catalogo: { planes: [], sueltos: [] } })
    const [propio] = await b.asignaciones.delCliente(CLIENTE_DEMO.id)
    expect(propio?.plantilla.nombre).toBe('Empuje, tirón y piernas')
    expect(propio?.plantilla.dias).toHaveLength(3)
    window.localStorage.clear()
  })
})

describe('la biblioteca del club en la demo', () => {
  it('cada suelto trae sus zonas y su equipo (los copia npm run catalogo)', () => {
    for (const s of catalogo.sueltos as ItemCatalogo[]) {
      expect(s.zonas?.length, s.nombre).toBeGreaterThan(0)
      expect(['sala', 'mancuernas', 'sin_equipo']).toContain(s.equipo)
    }
  })

  it('la demo entrega la biblioteca de ejercicios', async () => {
    const lista = await crearRepositoriosDemo().catalogo.ejercicios()
    expect(lista.length).toBeGreaterThan(40)
    expect(lista.every((e) => e.id && e.nombre && e.grupo)).toBe(true)
  })
})
