import type { SesionActiva } from '@/domain/sesion-activa'
import type { AlmacenSesiones } from './almacen-local'
import { sincronizarSesiones } from './sincronizar'

function almacenCon(sesiones: SesionActiva[]): AlmacenSesiones & { todas: Map<string, SesionActiva> } {
  const todas = new Map(sesiones.map((s) => [s.id, s]))
  return {
    todas,
    obtener: async (id) => todas.get(id) ?? null,
    guardar: async (s) => void todas.set(s.id, s),
    enCurso: async () => null,
    entreFechas: async (c) => [...todas.values()].filter((s) => s.clienteId === c),
    ultimaCompletada: async () => null,
    sugerencias: async () => new Map(),
  }
}

const base = (id: string, extra: Partial<SesionActiva> = {}): SesionActiva => ({
  id: `${id}-0000-4000-8000-000000000000`,
  clienteId: 'c1',
  asignacionId: 'a1',
  diaId: 'r1-d1',
  rutina: 'Piernas',
  programa: 'Fuerza',
  fecha: '2026-12-22',
  iniciadaEn: '2026-12-22T20:00:00.000Z',
  finalizadaEn: '2026-12-22T20:40:00.000Z',
  ejercicioActual: 0,
  pausada: false,
  pausadaDesde: null,
  tiempoPausadoMs: 0,
  descanso: null,
  estado: 'completada',
  ejercicios: [],
  version: 3,
  actualizadaEn: '2026-12-22T20:40:00.000Z',
  sincronizada: false,
  ...extra,
})

const ahora = new Date('2026-12-23T12:00:00Z')
const rechazo = (mensaje: string, code: string) => Object.assign(new Error(mensaje), { code })

describe('sincronizarSesiones', () => {
  it('sube las terminadas sin subir y las marca; no toca las en curso ni las ya subidas', async () => {
    const a = almacenCon([base('aaaaaaaa'), base('bbbbbbbb', { estado: 'en_curso', finalizadaEn: null }), base('cccccccc', { sincronizada: true })])
    const enviadas: string[] = []
    const r = await sincronizarSesiones(a, 'c1', async (d) => void enviadas.push(d.clave), ahora)
    expect(enviadas).toEqual(['aaaaaaaa-0000-4000-8000-000000000000'])
    expect(r).toEqual({ subidas: 1, pendientes: 0 })
    expect(a.todas.get('aaaaaaaa-0000-4000-8000-000000000000')!.sincronizada).toBe(true)
  })

  it('sin conexión se detiene y deja las sesiones para la próxima', async () => {
    const a = almacenCon([base('aaaaaaaa'), base('bbbbbbbb')])
    let intentos = 0
    const r = await sincronizarSesiones(a, 'c1', async () => {
      intentos++
      throw new TypeError('Failed to fetch')
    }, ahora)
    expect(intentos).toBe(1)
    expect(r).toEqual({ subidas: 0, pendientes: 2 })
    expect([...a.todas.values()].every((s) => !s.sincronizada)).toBe(true)
  })

  it('si la base rechaza los datos no se reintenta para siempre: queda en el celular', async () => {
    const a = almacenCon([base('aaaaaaaa'), base('bbbbbbbb')])
    const enviadas: string[] = []
    const r = await sincronizarSesiones(a, 'c1', async (d) => {
      enviadas.push(d.clave)
      if (d.clave.startsWith('aaaaaaaa')) throw rechazo('Hasta 40 ejercicios.', '22023')
    }, ahora)
    expect(enviadas).toHaveLength(2)
    expect(r).toEqual({ subidas: 1, pendientes: 0 })
    expect([...a.todas.values()].every((s) => s.sincronizada)).toBe(true)
  })

  it('una cuenta sin ficha activa no marca nada (puede volver a activarse)', async () => {
    const a = almacenCon([base('aaaaaaaa')])
    const r = await sincronizarSesiones(a, 'c1', async () => {
      throw rechazo('Tu cuenta no está vinculada a un socio activo.', '42501')
    }, ahora)
    expect(r).toEqual({ subidas: 0, pendientes: 1 })
    expect(a.todas.get('aaaaaaaa-0000-4000-8000-000000000000')!.sincronizada).toBe(false)
  })

  it('recién terminada y sin la sensación, espera unos minutos a que la elija en el resumen', async () => {
    const recien = base('aaaaaaaa', { finalizadaEn: '2026-12-23T11:57:00.000Z', actualizadaEn: '2026-12-23T11:57:00.000Z' })
    const conSensacion = base('bbbbbbbb', { finalizadaEn: '2026-12-23T11:57:00.000Z', sensacion: 'facil' })
    const a = almacenCon([recien, conSensacion])
    const enviadas: string[] = []
    const r = await sincronizarSesiones(a, 'c1', async (d) => void enviadas.push(d.clave), ahora)
    expect(enviadas).toEqual([conSensacion.id])
    expect(r).toEqual({ subidas: 1, pendientes: 1 })
    const despues = await sincronizarSesiones(a, 'c1', async (d) => void enviadas.push(d.clave), new Date('2026-12-23T12:10:00Z'))
    expect(despues.subidas).toBe(1)
  })

  it('las de más de 14 días ya no entran en la base: quedan en el celular sin reintentar', async () => {
    const vieja = base('aaaaaaaa', { finalizadaEn: '2026-12-01T20:00:00.000Z', actualizadaEn: '2026-12-01T20:00:00.000Z' })
    const a = almacenCon([vieja])
    let intentos = 0
    const r = await sincronizarSesiones(a, 'c1', async () => void intentos++, ahora)
    expect(intentos).toBe(0)
    expect(r).toEqual({ subidas: 0, pendientes: 0 })
    expect(a.todas.get(vieja.id)!.sincronizada).toBe(true)
  })
})
