import { z } from 'zod'

/**
 * Operaciones que el cliente puede hacer sin conexión.
 *
 * Cada operación lleva dos identificadores generados en el dispositivo:
 * - `id`: identifica la operación. Reenviarla no la aplica dos veces.
 * - `entidadId`: identifica el registro (sesión o serie). El servidor hace
 *   upsert por ese id, así un registro nunca se duplica.
 *
 * `versionBase` es la versión del registro que el dispositivo conocía al
 * editarlo: si en el servidor cambió (por ejemplo, la editó el entrenador),
 * hay conflicto y se resuelve con `resolverConflicto`.
 */

const uuid = z.uuid()
const instante = z.iso.datetime({ offset: true })
const unidad = z.enum(['kg', 'lb'])

const datosSerie = z.object({
  sesionId: uuid,
  ejercicioId: uuid,
  ejercicioAsignadoId: uuid.nullable(),
  numero: z.int().min(1).max(50),
  repeticiones: z.int().min(0).max(500).nullable(),
  carga: z.number().min(0).max(2000).nullable(),
  unidadCarga: unidad.nullable(),
  rpe: z.number().min(1).max(10).nullable(),
  completada: z.boolean(),
})

export const operacionSchema = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('sesion.iniciar'),
    datos: z.object({ asignacionId: uuid.nullable(), diaId: uuid.nullable(), iniciadaEn: instante }),
  }),
  z.object({
    tipo: z.literal('sesion.finalizar'),
    datos: z.object({ finalizadaEn: instante, estado: z.enum(['completada', 'abandonada']), notas: z.string().max(2000).nullable() }),
  }),
  z.object({ tipo: z.literal('serie.registrar'), datos: datosSerie }),
  z.object({ tipo: z.literal('serie.editar'), datos: datosSerie.partial().extend({ sesionId: uuid }) }),
  z.object({ tipo: z.literal('serie.eliminar'), datos: z.object({ sesionId: uuid }) }),
])

export const estadoOperacionSchema = z.enum(['pendiente', 'enviando', 'confirmada', 'error', 'conflicto'])

export const operacionPendienteSchema = z
  .object({
    id: uuid,
    entidadId: uuid,
    clienteId: uuid,
    creadaEn: instante,
    versionBase: z.int().min(0).nullable(),
    estado: estadoOperacionSchema,
    intentos: z.int().min(0),
    ultimoError: z.string().nullable(),
  })
  .and(operacionSchema)

export type Operacion = z.infer<typeof operacionSchema>
export type TipoOperacion = Operacion['tipo']
export type EstadoOperacion = z.infer<typeof estadoOperacionSchema>
export type OperacionPendiente = z.infer<typeof operacionPendienteSchema>

/** Tope de reintentos automáticos antes de pedir intervención. */
export const MAX_INTENTOS = 8

/** Espera antes del próximo reintento: exponencial con techo de 5 minutos. */
export function esperaReintentoMs(intentos: number): number {
  return Math.min(5 * 60_000, 2_000 * 2 ** Math.max(0, intentos))
}
