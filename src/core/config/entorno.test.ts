import { leerConfig } from './entorno'

function jwt(rol: string) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '')
  return `${b64({ alg: 'HS256' })}.${b64({ role: rol })}.firma`
}

const base = {
  VITE_APP_MODO: 'supabase',
  VITE_SUPABASE_URL: 'https://abcdefghijklmnop.supabase.co',
  VITE_SUPABASE_PROJECT_REF: 'abcdefghijklmnop',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_123',
}

describe('leerConfig', () => {
  it('exige un modo explícito', () => {
    const r = leerConfig({})
    expect(r.ok).toBe(false)
  })

  it('acepta el modo demostración sin datos de Supabase', () => {
    expect(leerConfig({ VITE_APP_MODO: 'demo' })).toEqual({ ok: true, config: { modo: 'demo' } })
  })

  it('acepta una configuración de Supabase coherente', () => {
    const r = leerConfig(base)
    expect(r.ok && r.config.modo).toBe('supabase')
  })

  it('rechaza una URL de otro proyecto', () => {
    const r = leerConfig({ ...base, VITE_SUPABASE_URL: 'https://otroproyecto.supabase.co' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.problemas.join(' ')).toMatch(/no corresponde/)
  })

  it('rechaza claves privilegiadas', () => {
    expect(leerConfig({ ...base, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abc' }).ok).toBe(false)
    expect(leerConfig({ ...base, VITE_SUPABASE_PUBLISHABLE_KEY: jwt('service_role') }).ok).toBe(false)
    expect(leerConfig({ ...base, VITE_SUPABASE_PUBLISHABLE_KEY: jwt('anon') }).ok).toBe(true)
  })

  it('en modo supabase no completa nada que falte', () => {
    const r = leerConfig({ VITE_APP_MODO: 'supabase' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.problemas).toHaveLength(3)
  })

  it('Supabase local exige PROJECT_REF=local', () => {
    expect(leerConfig({ ...base, VITE_SUPABASE_URL: 'http://127.0.0.1:54321' }).ok).toBe(false)
    expect(leerConfig({ ...base, VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PROJECT_REF: 'local' }).ok).toBe(true)
  })
})
