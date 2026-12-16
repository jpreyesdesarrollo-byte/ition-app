import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const nativa = vi.hoisted(() => ({ si: false }))
const llamadas = vi.hoisted(() => [] as string[])

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => nativa.si } }))
vi.mock('@capacitor/haptics', () => ({
  ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM' },
  NotificationType: { Success: 'SUCCESS', Warning: 'WARNING' },
  Haptics: {
    impact: vi.fn(async ({ style }: { style: string }) => void llamadas.push(`impacto:${style}`)),
    notification: vi.fn(async ({ type }: { type: string }) => void llamadas.push(`notificacion:${type}`)),
  },
}))
vi.mock('@capacitor-community/keep-awake', () => ({
  KeepAwake: {
    keepAwake: vi.fn(async () => void llamadas.push('despierta')),
    allowSleep: vi.fn(async () => void llamadas.push('puede-dormir')),
  },
}))
vi.mock('@capacitor-community/screen-brightness', () => ({
  ScreenBrightness: {
    getBrightness: vi.fn(async () => ({ brightness: 0.4 })),
    setBrightness: vi.fn(async ({ brightness }: { brightness: number }) => void llamadas.push(`brillo:${brightness}`)),
  },
}))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn(async () => ({ display: 'prompt' })),
    requestPermissions: vi.fn(async () => {
      llamadas.push('pedir-permiso')
      return { display: 'granted' }
    }),
    schedule: vi.fn(async ({ notifications }: { notifications: { id: number; title: string; body: string; schedule: { at: Date } }[] }) => {
      const n = notifications[0]!
      llamadas.push(`programar:${n.id}:${n.title}:${n.body}:${n.schedule.at.toISOString()}`)
    }),
    cancel: vi.fn(async ({ notifications }: { notifications: { id: number }[] }) => void llamadas.push(`cancelar:${notifications[0]!.id}`)),
  },
}))
vi.mock('@capacitor/share', () => ({
  Share: { share: vi.fn(async ({ title, text }: { title: string; text: string }) => void llamadas.push(`compartir:${title}:${text}`)) },
}))
vi.mock('@capacitor/status-bar', () => ({
  Style: { Dark: 'DARK', Light: 'LIGHT', Default: 'DEFAULT' },
  StatusBar: { setStyle: vi.fn(async ({ style }: { style: string }) => void llamadas.push(`barra:${style}`)) },
}))

const nativo = await import('./nativo')

beforeEach(() => {
  llamadas.length = 0
  nativa.si = true
})
afterEach(() => {
  nativa.si = false
})

describe('en la app del iPhone', () => {
  it('vibra suave, con éxito o con aviso', async () => {
    await nativo.vibrar('suave')
    await nativo.vibrar('exito')
    await nativo.vibrar('aviso')
    expect(llamadas).toEqual(['impacto:LIGHT', 'notificacion:SUCCESS', 'notificacion:WARNING'])
  })

  it('deja la pantalla prendida y después la suelta', async () => {
    await nativo.pantallaPrendida(true)
    await nativo.pantallaPrendida(false)
    expect(llamadas).toEqual(['despierta', 'puede-dormir'])
  })

  it('sube el brillo al máximo y lo devuelve a como estaba', async () => {
    const devolver = await nativo.brilloAlMaximo()
    await devolver()
    expect(llamadas).toEqual(['brillo:1', 'brillo:0.4'])
  })

  it('programa el aviso del descanso para cuando termina y lo cancela', async () => {
    const termina = new Date(Date.now() + 30_000)
    await nativo.avisarFinDescanso(termina, 'Va la serie 3')
    await nativo.cancelarAvisoDescanso()
    expect(llamadas).toEqual([
      'pedir-permiso',
      `programar:${nativo.ID_AVISO_DESCANSO}:Terminó el descanso:Va la serie 3:${termina.toISOString()}`,
      `cancelar:${nativo.ID_AVISO_DESCANSO}`,
    ])
  })

  it('no programa un aviso para un descanso que ya terminó', async () => {
    await nativo.avisarFinDescanso(new Date(Date.now() - 1000), 'Va la serie 3')
    expect(llamadas.some((l) => l.startsWith('programar'))).toBe(false)
  })

  it('comparte con el menú del iPhone', async () => {
    expect(await nativo.compartir({ titulo: 'Mi entrenamiento', texto: 'Piernas · 52 min' })).toBe(true)
    expect(llamadas).toEqual(['compartir:Mi entrenamiento:Piernas · 52 min'])
  })

  it('pone la hora y la batería en blanco sobre lo oscuro, y en negro sobre lo claro', async () => {
    await nativo.barraDeEstado('clara')
    await nativo.barraDeEstado('oscura')
    expect(llamadas).toEqual(['barra:DARK', 'barra:LIGHT'])
  })

  it('durante el telón de carga la barra va en blanco y al irse queda la que pidió la pantalla', async () => {
    await nativo.telonDeCarga(true)
    await nativo.barraDeEstado('oscura')
    await nativo.telonDeCarga(false)
    expect(llamadas).toEqual(['barra:DARK', 'barra:LIGHT'])
  })
})

describe('en la web', () => {
  it('no llama a nada del iPhone', async () => {
    nativa.si = false
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    await nativo.vibrar('suave')
    await nativo.pantallaPrendida(true)
    const devolver = await nativo.brilloAlMaximo()
    await devolver()
    await nativo.avisarFinDescanso(new Date(Date.now() + 30_000), 'x')
    await nativo.cancelarAvisoDescanso()
    await nativo.barraDeEstado('clara')
    expect(llamadas).toEqual([])
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('el aviso del fin del descanso vibra con el navegador si puede', async () => {
    nativa.si = false
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    await nativo.vibrar('aviso')
    expect(vibrate).toHaveBeenCalledWith([120, 80, 120])
  })

  it('compartir sin el menú del navegador devuelve false', async () => {
    nativa.si = false
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    expect(await nativo.compartir({ titulo: 'a', texto: 'b' })).toBe(false)
  })
})
