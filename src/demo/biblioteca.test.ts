import catalogo from '@/demo/catalogo.json'
import type { ItemCatalogo } from '@/features/catalogo/convertir'
import { filtrarRutinas, rutinasPorZona } from '@/features/biblioteca/filtrar'

const sueltos = catalogo.sueltos as ItemCatalogo[]

describe('filtrar rutinas del club', () => {
  it('piernas, 45 min, sala completa: solo rutinas de piernas que entran en el tiempo', () => {
    const r = filtrarRutinas(sueltos, { zonas: ['piernas'], minutos: 45, equipo: 'sala' })
    expect(r.length).toBeGreaterThan(2)
    expect(r.every((x) => x.item.zonas?.includes('piernas') && (x.item.minutos ?? 0) <= 50 && !x.masLarga)).toBe(true)
  })

  it('sin equipo no devuelve rutinas de sala; solo mancuernas no devuelve de sala', () => {
    expect(filtrarRutinas(sueltos, { zonas: ['piernas'], minutos: 60, equipo: 'sin_equipo' }).every((x) => x.item.equipo === 'sin_equipo')).toBe(true)
    expect(filtrarRutinas(sueltos, { zonas: ['piernas'], minutos: 60, equipo: 'mancuernas' }).every((x) => x.item.equipo !== 'sala')).toBe(true)
  })

  it('primero la que cubre las dos zonas elegidas', () => {
    const r = filtrarRutinas(sueltos, { zonas: ['piernas', 'gluteos'], minutos: 45, equipo: 'sala' })
    expect(r[0]!.item.zonas).toEqual(expect.arrayContaining(['piernas', 'gluteos']))
  })

  it('sin nada en el tiempo elegido: las más cortas que sí sirven, marcadas «un poco más larga»', () => {
    const r = filtrarRutinas(sueltos, { zonas: ['hombros'], minutos: 20, equipo: 'sala' })
    expect(r.length).toBeGreaterThan(0)
    expect(r.length).toBeLessThanOrEqual(3)
    expect(r.every((x) => x.masLarga)).toBe(true)
  })

  it('una zona que no tiene nada para ese equipo da una lista vacía (lo resuelve la pantalla)', () => {
    expect(filtrarRutinas(sueltos, { zonas: ['brazos'], minutos: 20, equipo: 'sin_equipo' })).toEqual([])
  })

  it('cuenta las rutinas de cada zona', () => {
    const c = rutinasPorZona(sueltos)
    expect(c.piernas).toBeGreaterThan(5)
    expect(c.brazos).toBe(1)
  })
})
