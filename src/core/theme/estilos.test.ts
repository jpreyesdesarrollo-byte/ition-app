import { readFileSync } from 'node:fs'

const css = readFileSync('src/core/theme/estilos.css', 'utf8')
const raiz = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))
const color = (n: string) => {
  const m = raiz.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))
  if (!m) throw new Error(`falta --${n}`)
  return m[1]!
}
const luz = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m)
  return (x! + 0.05) / (y! + 0.05)
}

describe('Tokens de la piel nueva', () => {
  it('las líneas se ven sobre el tono del fondo (como antes sobre blanco)', () => {
    expect(contraste(color('linea'), color('fondo'))).toBeGreaterThanOrEqual(1.15)
    expect(contraste(color('superficie-hundida'), color('fondo'))).toBeGreaterThanOrEqual(1.1)
  })

  it('lo elegido en turquesa se lee sobre el tono y sobre blanco', () => {
    expect(contraste(color('marca-elegido'), color('fondo'))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(color('marca-elegido'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
})
