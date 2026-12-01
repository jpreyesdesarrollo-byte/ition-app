/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

/**
 * Reglas de arquitectura verificadas sobre el código real:
 * límites entre capas y ausencia de dependencias circulares.
 * Complementa las reglas de ESLint (eslint.config.js).
 */
const SRC = resolve(import.meta.dirname, '..')

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) return n === 'test' ? [] : archivos(p)
    return /\.(ts|tsx)$/.test(n) && !/\.test\.(ts|tsx)$/.test(n) ? [p] : []
  })
}

function resolver(desde: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = resolve(dirname(desde), spec)
  else return null
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const p = base + ext
    try {
      if (statSync(p).isFile()) return p
    } catch {
      // probar la siguiente extensión
    }
  }
  return null // CSS u otros recursos
}

function imports(archivo: string): { spec: string; soloTipos: boolean }[] {
  const texto = readFileSync(archivo, 'utf8')
  const r: { spec: string; soloTipos: boolean }[] = []
  for (const m of texto.matchAll(/^\s*(import|export)\s+(type\s+)?[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
    r.push({ spec: m[3]!, soloTipos: !!m[2] })
  }
  for (const m of texto.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) r.push({ spec: m[1]!, soloTipos: false })
  return r
}

const capa = (p: string) => relative(SRC, p).split('/')[0] ?? ''

const PROHIBIDO: Record<string, string[]> = {
  core: ['domain', 'features', 'apps', 'demo'],
  domain: ['core', 'features', 'apps', 'demo'],
  features: ['apps', 'demo'],
  lib: ['core', 'domain', 'features', 'apps', 'demo'],
  demo: ['apps'],
}

const todos = archivos(SRC)
const grafo = new Map(
  todos.map((a) => [a, imports(a).map((i) => ({ ...i, destino: resolver(a, i.spec) }))] as const),
)

describe('arquitectura', () => {
  it('respeta los límites entre capas', () => {
    const violaciones: string[] = []
    for (const [archivo, deps] of grafo) {
      const prohibidas = PROHIBIDO[capa(archivo)] ?? []
      for (const d of deps) {
        if (d.destino && prohibidas.includes(capa(d.destino))) {
          violaciones.push(`${relative(SRC, archivo)} → ${d.spec}`)
        }
      }
    }
    expect(violaciones).toEqual([])
  })

  it('domain no usa React ni Supabase', () => {
    const malos = [...grafo]
      .filter(([a]) => capa(a) === 'domain')
      .flatMap(([a, deps]) => deps.filter((d) => /^(react|@supabase|@tanstack)/.test(d.spec)).map((d) => `${relative(SRC, a)} → ${d.spec}`))
    expect(malos).toEqual([])
  })

  it('no hay dependencias circulares', () => {
    const ciclos: string[] = []
    const estado = new Map<string, 'visitando' | 'listo'>()
    const pila: string[] = []
    const visitar = (a: string) => {
      estado.set(a, 'visitando')
      pila.push(a)
      for (const d of grafo.get(a) ?? []) {
        if (!d.destino || d.soloTipos) continue
        const e = estado.get(d.destino)
        if (e === 'visitando') {
          const desde = pila.indexOf(d.destino)
          ciclos.push([...pila.slice(desde), d.destino].map((p) => relative(SRC, p)).join(' → '))
        } else if (!e) visitar(d.destino)
      }
      pila.pop()
      estado.set(a, 'listo')
    }
    todos.forEach((a) => estado.has(a) || visitar(a))
    expect(ciclos).toEqual([])
  })
})
