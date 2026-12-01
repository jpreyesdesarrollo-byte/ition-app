import { aFechaISO, esFechaISO, type FechaISO } from '@/lib/fechas'
import type { EjercicioAsignado, Id, MedidaEjercicio, UnidadCarga } from './modelos'

/**
 * Sesión de entrenamiento en curso. Es independiente de la plantilla: al
 * empezar se copia lo que indicó el entrenador, y lo que se registra queda
 * en la sesión. Todo cambio pasa por `aplicar`, una función pura; la capa de
 * datos la guarda en el dispositivo (IndexedDB) después de cada acción.
 */

export type EstadoSerie = 'pendiente' | 'completada'

export interface SerieSesion {
  /** Id generado en el dispositivo: el servidor no la duplica al sincronizar. */
  id: Id
  numero: number
  /** Repeticiones o segundos, según la medida del ejercicio. */
  cantidad: number
  /** Null si el ejercicio no lleva peso. */
  carga: number | null
  estado: EstadoSerie
  completadaEn: string | null
  /** La persona cambió los valores a mano: ya no se completan solos con la serie anterior. */
  editada: boolean
}

export interface EjercicioSesion {
  ejercicioAsignadoId: Id
  ejercicioId: Id
  nombre: string
  claveFoto: string | null
  medida: MedidaEjercicio
  porLado: boolean
  conPeso: boolean
  unidadCarga: UnidadCarga
  objetivo: { series: number; repeticionesMin: number; repeticionesMax: number; segundos: number | null }
  descansoSegundos: number
  series: SerieSesion[]
}

export interface DescansoActivo {
  /** Momento de fin, guardado: el tiempo restante se calcula siempre contra el reloj. */
  terminaEn: string | null
  /** Restante congelado mientras la sesión está en pausa. */
  restanteMs: number | null
  duracionSegundos: number
  /** Lo que viene después del descanso. */
  proxima: { ejercicioIndice: number; serieNumero: number }
}

export type EstadoSesionActiva = 'en_curso' | 'completada' | 'abandonada'

export interface SesionActiva {
  id: Id
  clienteId: Id
  asignacionId: Id
  diaId: Id
  /** Día de entrenamiento y programa, como estaban al empezar. */
  rutina: string
  programa: string
  fecha: FechaISO
  iniciadaEn: string
  finalizadaEn: string | null
  ejercicioActual: number
  pausada: boolean
  pausadaDesde: string | null
  tiempoPausadoMs: number
  descanso: DescansoActivo | null
  estado: EstadoSesionActiva
  ejercicios: EjercicioSesion[]
  /** Cómo se sintió la persona, si lo contó al terminar. Opcional: las sesiones viejas no lo tienen. */
  sensacion?: Sensacion | null
  /** Sube con cada cambio: sirve para detectar conflictos al sincronizar. */
  version: number
  actualizadaEn: string
  sincronizada: boolean
}

/** Valores de una sesión anterior para sugerir en la nueva, por ejercicio asignado. */
export type Sugerencias = Map<Id, { cantidad: number; carga: number | null }[]>

/** Lo que se registró en cada ejercicio de una sesión, para sugerirlo la próxima vez. */
export function sugerenciasDeSesion(s: SesionActiva | null | undefined): Sugerencias {
  const r: Sugerencias = new Map()
  for (const e of s?.ejercicios ?? []) {
    const hechas = e.series.filter((x) => x.estado === 'completada')
    if (hechas.length)
      r.set(
        e.ejercicioAsignadoId,
        hechas.map((x) => ({ cantidad: x.cantidad, carga: x.carga })),
      )
  }
  return r
}

/** La última sesión completada de la lista (por fecha y hora de fin). */
export function ultimaCompletada(sesiones: readonly SesionActiva[]): SesionActiva | null {
  return (
    sesiones
      .filter((s) => s.estado === 'completada')
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.finalizadaEn ?? '').localeCompare(a.finalizadaEn ?? ''))[0] ?? null
  )
}

export interface DatosNuevaSesion {
  id: Id
  clienteId: Id
  asignacionId: Id
  diaId: Id
  rutina: string
  programa: string
  fecha: FechaISO
  ejercicios: EjercicioAsignado[]
  ahora: Date
  nuevoId: () => Id
  sugerencias?: Sugerencias
}

/**
 * Una sesión se empieza o se registra el día que le corresponde o después,
 * nunca antes: una rutina de un día que todavía no llegó se puede consultar,
 * pero no entrenar. Son fechas de calendario en el huso del dispositivo.
 */
export function sesionDisponible(fecha: FechaISO, hoy: FechaISO): boolean {
  return fecha <= hoy
}

/** Se intentó abrir una sesión de una fecha que todavía no llegó. */
export class SesionNoDisponible extends Error {
  constructor(readonly fecha: FechaISO) {
    super('Este entrenamiento todavía no está disponible.')
    this.name = 'SesionNoDisponible'
  }
}

/**
 * Crea la sesión de un día de rutina. La fecha tiene que ser una fecha real
 * y no puede ser posterior al día de `ahora`: ninguna pantalla crea una
 * sesión anticipada, aunque llegue con una dirección armada a mano.
 */
export function crearSesion(d: DatosNuevaSesion): SesionActiva {
  if (!esFechaISO(d.fecha)) throw new Error(`Fecha de sesión inválida: ${d.fecha}`)
  if (!sesionDisponible(d.fecha, aFechaISO(d.ahora))) throw new SesionNoDisponible(d.fecha)
  const ahora = d.ahora.toISOString()
  const ejercicios = [...d.ejercicios]
    .sort((a, b) => a.orden - b.orden)
    .map((e): EjercicioSesion => {
      const medida = e.medida ?? 'repeticiones'
      const conPeso = e.conPeso ?? true
      const previas = d.sugerencias?.get(e.id)
      const cantidadBase = medida === 'tiempo' ? (e.duracionSegundos ?? e.repeticionesMax) : e.repeticionesMax
      return {
        ejercicioAsignadoId: e.id,
        ejercicioId: e.ejercicio.id,
        nombre: e.ejercicio.nombre,
        claveFoto: e.ejercicio.claveFoto ?? null,
        medida,
        porLado: e.porLado ?? false,
        conPeso,
        unidadCarga: e.unidadCarga ?? 'kg',
        objetivo: {
          series: e.series,
          repeticionesMin: e.repeticionesMin,
          repeticionesMax: e.repeticionesMax,
          segundos: medida === 'tiempo' ? cantidadBase : null,
        },
        descansoSegundos: e.descansoSegundos,
        series: Array.from({ length: e.series }, (_, i) => {
          const previa = previas?.[i] ?? previas?.at(-1)
          return {
            id: d.nuevoId(),
            numero: i + 1,
            cantidad: previa?.cantidad ?? cantidadBase,
            carga: conPeso ? (previa?.carga ?? e.cargaSugerida) : null,
            estado: 'pendiente',
            completadaEn: null,
            editada: false,
          }
        }),
      }
    })

  return {
    id: d.id,
    clienteId: d.clienteId,
    asignacionId: d.asignacionId,
    diaId: d.diaId,
    rutina: d.rutina,
    programa: d.programa,
    fecha: d.fecha,
    iniciadaEn: ahora,
    finalizadaEn: null,
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado: 'en_curso',
    ejercicios,
    version: 1,
    actualizadaEn: ahora,
    sincronizada: false,
  }
}

export type Sensacion = 'muy_facil' | 'facil' | 'moderado' | 'exigente' | 'muy_exigente'

export const SENSACIONES: readonly Sensacion[] = ['muy_facil', 'facil', 'moderado', 'exigente', 'muy_exigente']

export type AccionSesion =
  | { tipo: 'serie.valor'; ejercicio: number; serie: number; campo: 'cantidad' | 'carga'; valor: number | null }
  | { tipo: 'serie.confirmar'; ejercicio: number; serie: number }
  | { tipo: 'serie.desmarcar'; ejercicio: number; serie: number }
  | { tipo: 'ejercicio.ir'; indice: number }
  | { tipo: 'pausa.alternar' }
  | { tipo: 'descanso.ajustar'; segundos: number }
  | { tipo: 'descanso.terminar' }
  | { tipo: 'sesion.finalizar' }
  | { tipo: 'sesion.descartar' }
  /** Después de terminar: cómo se sintió (null la borra). Lo único que cambia en una sesión completada. */
  | { tipo: 'sesion.sensacion'; valor: Sensacion | null }

/** Límites de lo que se puede cargar en una serie. */
export const LIMITES = { cantidadMax: 999, cargaMax: 2000 } as const

function limitar(valor: number | null, max: number): number | null {
  if (valor === null || !Number.isFinite(valor)) return null
  return Math.min(max, Math.max(0, Math.round(valor * 100) / 100))
}

/** La próxima serie pendiente desde un punto: primero en el mismo ejercicio, después en los siguientes. */
export function proximaPendiente(s: SesionActiva, desdeEjercicio: number): { ejercicioIndice: number; serieNumero: number } | null {
  const total = s.ejercicios.length
  for (let k = 0; k < total; k++) {
    const i = (desdeEjercicio + k) % total
    const serie = s.ejercicios[i]!.series.find((x) => x.estado === 'pendiente')
    if (serie) return { ejercicioIndice: i, serieNumero: serie.numero }
  }
  return null
}

export function progreso(s: SesionActiva): { completadas: number; total: number } {
  let completadas = 0
  let total = 0
  for (const e of s.ejercicios) {
    total += e.series.length
    completadas += e.series.filter((x) => x.estado === 'completada').length
  }
  return { completadas, total }
}

export function descansoRestanteMs(s: SesionActiva, ahora: Date): number {
  const d = s.descanso
  if (!d) return 0
  if (d.restanteMs !== null) return d.restanteMs
  if (!d.terminaEn) return 0
  return Math.max(0, new Date(d.terminaEn).getTime() - ahora.getTime())
}

function conCambios(s: SesionActiva, ahora: Date, cambios: Partial<SesionActiva>): SesionActiva {
  return { ...s, ...cambios, version: s.version + 1, actualizadaEn: ahora.toISOString(), sincronizada: false }
}

function cambiarSerie(s: SesionActiva, ej: number, num: number, f: (x: SerieSesion) => SerieSesion): EjercicioSesion[] {
  return s.ejercicios.map((e, i) => (i !== ej ? e : { ...e, series: e.series.map((x) => (x.numero === num ? f(x) : x)) }))
}

/** Después de un descanso: si el ejercicio actual ya no tiene pendientes, pasa al que sigue. */
function avanzarSiTermino(s: SesionActiva): number {
  const actual = s.ejercicios[s.ejercicioActual]
  if (actual && actual.series.some((x) => x.estado === 'pendiente')) return s.ejercicioActual
  return proximaPendiente(s, s.ejercicioActual)?.ejercicioIndice ?? s.ejercicioActual
}

/**
 * Aplica una acción. Una sesión terminada o descartada ya no cambia. En
 * pausa no se registran series ni corre el descanso; navegar sí se puede.
 */
export function aplicar(s: SesionActiva, a: AccionSesion, ahora: Date): SesionActiva {
  if (a.tipo === 'sesion.sensacion') {
    if (s.estado !== 'completada' || (s.sensacion ?? null) === a.valor) return s
    return conCambios(s, ahora, { sensacion: a.valor })
  }
  if (s.estado !== 'en_curso') return s
  const enPausa =
    s.pausada && a.tipo !== 'pausa.alternar' && a.tipo !== 'ejercicio.ir' && a.tipo !== 'sesion.finalizar' && a.tipo !== 'sesion.descartar'
  if (enPausa) return s

  switch (a.tipo) {
    case 'serie.valor': {
      const e = s.ejercicios[a.ejercicio]
      if (!e) return s
      if (a.campo === 'carga' && !e.conPeso) return s
      const valor = a.campo === 'cantidad' ? (limitar(a.valor, LIMITES.cantidadMax) ?? 0) : limitar(a.valor, LIMITES.cargaMax)
      return conCambios(s, ahora, {
        ejercicios: cambiarSerie(s, a.ejercicio, a.serie, (x) => ({ ...x, [a.campo]: valor, editada: true })),
      })
    }

    case 'serie.confirmar': {
      const e = s.ejercicios[a.ejercicio]
      const serie = e?.series.find((x) => x.numero === a.serie)
      if (!e || !serie || serie.estado === 'completada') return s
      let ejercicios = cambiarSerie(s, a.ejercicio, a.serie, (x) => ({
        ...x,
        estado: 'completada',
        completadaEn: ahora.toISOString(),
      }))
      // Prepara las series siguientes del mismo ejercicio con lo que se acaba de hacer.
      ejercicios = ejercicios.map((ej, i) =>
        i !== a.ejercicio
          ? ej
          : {
              ...ej,
              series: ej.series.map((x) =>
                x.numero > a.serie && x.estado === 'pendiente' && !x.editada ? { ...x, cantidad: serie.cantidad, carga: serie.carga } : x,
              ),
            },
      )
      const despues = { ...s, ejercicios, ejercicioActual: a.ejercicio }
      const proxima = proximaPendiente(despues, a.ejercicio)
      const descansoSeg = e.descansoSegundos
      if (proxima && descansoSeg > 0) {
        return conCambios(s, ahora, {
          ejercicios,
          ejercicioActual: a.ejercicio,
          descanso: {
            terminaEn: new Date(ahora.getTime() + descansoSeg * 1000).toISOString(),
            restanteMs: null,
            duracionSegundos: descansoSeg,
            proxima,
          },
        })
      }
      return conCambios(s, ahora, { ejercicios, descanso: null, ejercicioActual: avanzarSiTermino(despues) })
    }

    case 'serie.desmarcar': {
      const serie = s.ejercicios[a.ejercicio]?.series.find((x) => x.numero === a.serie)
      if (!serie || serie.estado !== 'completada') return s
      return conCambios(s, ahora, {
        ejercicios: cambiarSerie(s, a.ejercicio, a.serie, (x) => ({ ...x, estado: 'pendiente', completadaEn: null })),
      })
    }

    case 'ejercicio.ir': {
      if (a.indice < 0 || a.indice >= s.ejercicios.length || a.indice === s.ejercicioActual) return s
      return conCambios(s, ahora, { ejercicioActual: a.indice })
    }

    case 'pausa.alternar': {
      if (!s.pausada) {
        const restante = s.descanso ? descansoRestanteMs(s, ahora) : null
        return conCambios(s, ahora, {
          pausada: true,
          pausadaDesde: ahora.toISOString(),
          descanso: s.descanso ? { ...s.descanso, terminaEn: null, restanteMs: restante } : null,
        })
      }
      const pausadoMs = s.pausadaDesde ? Math.max(0, ahora.getTime() - new Date(s.pausadaDesde).getTime()) : 0
      return conCambios(s, ahora, {
        pausada: false,
        pausadaDesde: null,
        tiempoPausadoMs: s.tiempoPausadoMs + pausadoMs,
        descanso: s.descanso
          ? {
              ...s.descanso,
              terminaEn: new Date(ahora.getTime() + (s.descanso.restanteMs ?? 0)).toISOString(),
              restanteMs: null,
            }
          : null,
      })
    }

    case 'descanso.ajustar': {
      if (!s.descanso) return s
      const restante = descansoRestanteMs(s, ahora)
      const nuevo = Math.max(0, restante + a.segundos * 1000)
      if (nuevo === 0) return aplicar(s, { tipo: 'descanso.terminar' }, ahora)
      return conCambios(s, ahora, {
        descanso: {
          ...s.descanso,
          duracionSegundos: Math.max(1, s.descanso.duracionSegundos + a.segundos),
          terminaEn: new Date(ahora.getTime() + nuevo).toISOString(),
          restanteMs: null,
        },
      })
    }

    case 'descanso.terminar': {
      if (!s.descanso) return s
      const sin = { ...s, descanso: null }
      return conCambios(s, ahora, { descanso: null, ejercicioActual: avanzarSiTermino(sin) })
    }

    case 'sesion.finalizar':
      return conCambios(s, ahora, {
        estado: 'completada',
        finalizadaEn: ahora.toISOString(),
        descanso: null,
        pausada: false,
        pausadaDesde: null,
      })

    case 'sesion.descartar':
      return conCambios(s, ahora, {
        estado: 'abandonada',
        finalizadaEn: ahora.toISOString(),
        descanso: null,
        pausada: false,
        pausadaDesde: null,
      })
  }
}
