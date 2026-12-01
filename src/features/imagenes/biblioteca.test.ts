import { EJERCICIOS_CON_VIDEO } from './ejercicios-con-video'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BIBLIOTECA, fotoDeCategoria, fotoDeEjercicio, type FotoEntrenamiento } from './biblioteca'

/** Ancho y alto de un WebP leyendo su encabezado (VP8, VP8L o VP8X). */
function medidaWebp(ruta: string): { ancho: number; alto: number } {
  const b = readFileSync(resolve('public', ruta.replace(/^\//, '')))
  const tipo = b.toString('ascii', 12, 16)
  if (tipo === 'VP8X') return { ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3) }
  if (tipo === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { ancho: 1 + (bits & 0x3fff), alto: 1 + ((bits >> 14) & 0x3fff) }
  }
  return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff }
}

const portadas = Object.values(BIBLIOTECA).flatMap((e) => Object.values(e.variantes) as FotoEntrenamiento[])
const CON_VIDEO = [
  'press-banca',
  'elevaciones-laterales',
  'remo-mancuerna',
  'jalon-pecho',
  'curl-biceps',
  'sentadilla-goblet',
  'peso-muerto-rumano',
  'zancadas',
  'puente-gluteos',
  'plancha-frontal',
  'press-militar',
  'flexiones',
  ...EJERCICIOS_CON_VIDEO.map((e) => e.clave),
]
const ejercicios = ['estocada-mancuernas', 'rotacion-toracica', ...CON_VIDEO].flatMap((clave) =>
  (['femenina', 'masculina'] as const).map((v) => fotoDeEjercicio(clave, v)!),
)

describe('biblioteca de fotos', () => {
  it('portadas de rutina: elige la variante según la preferencia', () => {
    expect(fotoDeCategoria('fuerza-tren-superior', 'femenina')?.src).toBe('/images/training/upper-body-female.webp')
    expect(fotoDeCategoria('fuerza-tren-superior', 'masculina')?.src).toBe('/images/training/upper-body-male.webp')
    expect(fotoDeCategoria('fuerza-tren-inferior', 'femenina')?.src).toBe('/images/training/lower-body-female.webp')
    expect(fotoDeCategoria('fuerza-tren-inferior', 'masculina')?.src).toBe('/images/training/lower-body-male.webp')
    expect(fotoDeCategoria('fuerza-cuerpo-completo', 'masculina')?.src).toBe('/images/training/full-body-male.webp')
    expect(fotoDeCategoria('movilidad', 'femenina')?.src).toBe('/images/training/mobility-female.webp')
    expect(fotoDeCategoria('movilidad', 'masculina')?.src).toBe('/images/training/mobility-male.webp')
  })

  it('si falta la variante, usa la predeterminada de la categoría', () => {
    for (const categoria of Object.keys(BIBLIOTECA) as (keyof typeof BIBLIOTECA)[]) {
      const entrada = BIBLIOTECA[categoria]
      expect(fotoDeCategoria(categoria, 'neutra')).toBe(entrada.variantes[entrada.predeterminada])
    }
    // Cuerpo completo solo tiene la masculina.
    expect(fotoDeCategoria('fuerza-cuerpo-completo', 'femenina')?.src).toBe('/images/training/full-body-male.webp')
  })

  it('sin categoría no hay foto de biblioteca (se usa la de la rutina)', () => {
    expect(fotoDeCategoria(null, 'femenina')).toBeNull()
    expect(fotoDeCategoria(undefined, 'masculina')).toBeNull()
  })

  it('las portadas masculinas no se usan como demostración de un ejercicio', () => {
    const masculinas = new Set(Object.values(BIBLIOTECA).map((e) => e.variantes.masculina?.src))
    for (const clave of ['press-banca', 'estocada-mancuernas', 'rotacion-toracica']) {
      expect(masculinas.has(fotoDeEjercicio(clave, 'masculina')!.src)).toBe(false)
    }
    expect(fotoDeEjercicio('press-banca', 'masculina')?.src).toBe('/images/training/bench-press-male.webp')
    expect(fotoDeEjercicio('face-pull', 'masculina')).toBeNull()
  })

  it('el video de un ejercicio vale para cualquier variante de foto', () => {
    const femenina = fotoDeEjercicio('press-banca', 'femenina')!
    const masculina = fotoDeEjercicio('press-banca', 'masculina')!
    expect(femenina.src).not.toBe(masculina.src)
    expect(femenina.video?.src).toBe('/videos/training/press-banca.mp4')
    expect(masculina.video?.src).toBe('/videos/training/press-banca.mp4')
    // La referencia del press iba rápida: se reproduce más lento.
    expect(femenina.video?.velocidad).toBe(0.6)
    // Un ejercicio que solo tiene video usa un cuadro del mismo video como foto.
    expect(fotoDeEjercicio('sentadilla-goblet', 'femenina')?.src).toBe('/images/training/sentadilla-goblet-video.webp')
    expect(fotoDeEjercicio('sentadilla-goblet', 'femenina')?.video?.velocidad).toBeUndefined()
  })

  it('cada video y su cuadro existen', () => {
    for (const clave of CON_VIDEO) {
      const f = fotoDeEjercicio(clave, 'masculina')!
      expect(existsSync(resolve('public', f.video!.src.replace(/^\//, ''))), clave).toBe(true)
      expect(existsSync(resolve('public', f.video!.poster!.replace(/^\//, ''))), clave).toBe(true)
    }
  })

  it('cada archivo existe y mide lo que dice el registro; la versión chica tiene 720 px', () => {
    for (const f of [...portadas, ...ejercicios]) {
      expect(medidaWebp(f.src), f.src).toEqual({ ancho: f.ancho, alto: f.alto })
      const chica = f.tamanos.find((t) => t.ancho === 720)!
      const m = medidaWebp(chica.src)
      expect(m.ancho, chica.src).toBe(720)
      expect(Math.abs(m.alto / m.ancho - f.alto / f.ancho)).toBeLessThan(0.01)
    }
  })
})
