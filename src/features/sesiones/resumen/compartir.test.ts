import { describe, expect, it } from 'vitest'
import { textoParaCompartir } from './compartir'

const base = { completa: true, duracionMs: 52 * 60_000, series: { hechas: 18, total: 18 }, volumen: null, repeticiones: 0, ejercicios: [], records: [] }

describe('textoParaCompartir', () => {
  it('dice la rutina, el tiempo y las series', () => {
    expect(textoParaCompartir('Piernas', base)).toBe('Terminé Piernas en ITION: 52 min · 18 series.')
  })
  it('suma los récords si hubo', () => {
    const r = { ...base, records: [{ clave: 'a' }, { clave: 'b' }] } as never
    expect(textoParaCompartir('Piernas', r)).toBe('Terminé Piernas en ITION: 52 min · 18 series · 2 récords.')
  })
  it('sin duración ni series completas no inventa nada', () => {
    expect(textoParaCompartir('Espalda', { ...base, completa: false, duracionMs: null, series: { hechas: 1, total: 12 } })).toBe('Entrené Espalda en ITION: 1 serie.')
  })
})
