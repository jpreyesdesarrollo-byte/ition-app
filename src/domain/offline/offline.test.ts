import { nuevoId } from '@/lib/ids'
import { crearColaEnMemoria } from './cola-en-memoria'
import { resolverConflicto } from './conflictos'
import { estadoSincronizacion } from './estado-sincronizacion'
import { esperaReintentoMs, operacionPendienteSchema, type OperacionPendiente } from './operaciones'

function serie(creadaEn = new Date().toISOString()): OperacionPendiente {
  return {
    id: nuevoId(),
    entidadId: nuevoId(),
    clienteId: nuevoId(),
    creadaEn,
    versionBase: null,
    estado: 'pendiente',
    intentos: 0,
    ultimoError: null,
    tipo: 'serie.registrar',
    datos: {
      sesionId: nuevoId(),
      ejercicioId: nuevoId(),
      ejercicioAsignadoId: null,
      numero: 1,
      repeticiones: 10,
      carga: 40,
      unidadCarga: 'kg',
      rpe: null,
      completada: true,
    },
  }
}

describe('operaciones offline', () => {
  it('valida una operación bien formada y rechaza datos imposibles', () => {
    const op = serie()
    expect(operacionPendienteSchema.safeParse(op).success).toBe(true)
    const mala = { ...op, datos: { ...op.datos, numero: 0 } }
    expect(operacionPendienteSchema.safeParse(mala).success).toBe(false)
  })

  it('la cola no duplica una operación reenviada', async () => {
    const cola = crearColaEnMemoria()
    const op = serie()
    await cola.encolar(op)
    await cola.encolar(op)
    expect((await cola.contar()).pendiente).toBe(1)
  })

  it('la cola entrega en orden de creación y cuenta intentos fallidos', async () => {
    const cola = crearColaEnMemoria()
    const segunda = serie('2026-01-01T10:00:05.000Z')
    const primera = serie('2026-01-01T10:00:00.000Z')
    await cola.encolar(segunda)
    await cola.encolar(primera)
    expect((await cola.proximas(5)).map((o) => o.id)).toEqual([primera.id, segunda.id])
    await cola.marcar(primera.id, 'error', 'sin red')
    const [reintento] = await cola.proximas(1)
    expect(reintento?.intentos).toBe(1)
    await cola.marcar(segunda.id, 'confirmada')
    expect(await cola.limpiarConfirmadas()).toBe(1)
  })

  it('la espera entre reintentos crece y tiene techo', () => {
    expect(esperaReintentoMs(0)).toBeLessThan(esperaReintentoMs(3))
    expect(esperaReintentoMs(30)).toBe(5 * 60_000)
  })
})

describe('estado de sincronización', () => {
  const vacio = { pendiente: 0, enviando: 0, confirmada: 0, error: 0, conflicto: 0 }
  it('al día cuando no hay nada', () => expect(estadoSincronizacion(vacio, true)).toEqual({ tipo: 'al_dia' }))
  it('sin conexión con pendientes', () =>
    expect(estadoSincronizacion({ ...vacio, pendiente: 2 }, false)).toEqual({ tipo: 'sin_conexion', pendientes: 2 }))
  it('los conflictos piden atención', () =>
    expect(estadoSincronizacion({ ...vacio, conflicto: 1 }, true).tipo).toBe('requiere_atencion'))
})

describe('resolverConflicto', () => {
  it('crear algo que ya existe es un reenvío: se conserva lo remoto', () => {
    expect(resolverConflicto(null, { version: 1, editadoPor: 'cliente' }, 'crear').tipo).toBe('conservar_remoto')
  })
  it('editar sin cambios remotos aplica lo local', () => {
    expect(resolverConflicto(3, { version: 3, editadoPor: 'cliente' }, 'editar').tipo).toBe('aplicar_local')
  })
  it('si el entrenador editó, se pregunta', () => {
    expect(resolverConflicto(3, { version: 4, editadoPor: 'entrenador' }, 'editar').tipo).toBe('preguntar')
  })
})
