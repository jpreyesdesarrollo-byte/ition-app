import type { FechaISO } from '@/lib/fechas'
import type { Id } from '../modelos'

/**
 * Entrenamiento por bloques (híbrido / HYROX y combinado con fuerza).
 *
 * Convive con las rutinas tradicionales (`AsignacionRutina` y
 * `SesionActiva`), que no cambian. Una sesión planificada se arma con
 * bloques configurables; cada bloque tiene pasos (movimientos con sus
 * objetivos). Las unidades van siempre explícitas en el nombre del campo:
 * metros, repeticiones, segundos y kilos.
 *
 * `esquema` es la versión del formato guardado: si cambia, la lectura de
 * datos viejos se adapta en `leerPlan` (plan.ts), nunca en las pantallas.
 */

export const ESQUEMA_PLAN = 1

/** Modalidad de la sesión: fuerza tradicional, híbrida o combinada. Se elige por sesión, no por cuenta. */
export type Modalidad = 'strength' | 'hybrid' | 'mixed'

export type TipoBloque = 'warmup' | 'strength' | 'circuit' | 'intervals' | 'endurance' | 'for_time' | 'amrap' | 'cooldown'

export type Nivel = 'inicial' | 'intermedio' | 'avanzado'

/** Objetivos combinables de un paso. Ninguno es obligatorio en general: depende del bloque y del movimiento. */
export interface ObjetivoPaso {
  metros?: number | null
  repeticiones?: number | null
  segundos?: number | null
  cargaKg?: number | null
  /** Ritmo objetivo como texto libre («5:00 /km», «2:05 /500 m»). */
  ritmo?: string | null
  /** Solo en bloques de fuerza: series de `repeticiones` (o de `segundos`). */
  series?: number | null
}

export type Lado = 'cada_lado' | 'izquierdo' | 'derecho'

export interface PasoBloque {
  id: Id
  /** Id estable del movimiento (biblioteca híbrida o general). */
  movimientoId: Id
  /** Nombre como estaba al planificar: la sesión se lee aunque el movimiento cambie. */
  nombre: string
  orden: number
  objetivo: ObjetivoPaso
  /** Descanso después del paso (en fuerza: entre series). */
  descansoSegundos?: number | null
  notas?: string | null
  lado?: Lado | null
}

export interface IntervaloBloque {
  trabajoSegundos: number
  recuperacionSegundos: number
  repeticiones: number
  /** Intervalos por distancia: cada esfuerzo es de estos metros en vez de un tiempo. */
  porDistanciaMetros?: number | null
}

export interface Bloque {
  id: Id
  orden: number
  titulo: string
  tipo: TipoBloque
  /** Línea breve para el alumno («8 min de trote suave + movilidad»). */
  descripcion?: string | null
  /** Circuito, for time: cuántas veces se repite la secuencia. */
  rondas?: number | null
  /** Duración orientativa (calentamiento, vuelta a la calma), límite (for time) o total (AMRAP), en minutos. */
  duracionMinutos?: number | null
  descansoEntreRondasSegundos?: number | null
  /** Por defecto no hay descanso después de la última ronda. */
  descansoTrasUltimaRonda?: boolean
  intervalo?: IntervaloBloque | null
  /** Se muestra resaltado («Bloque clave»). */
  destacado?: boolean
  notas?: string | null
  pasos: PasoBloque[]
}

export type EstadoPlan = 'borrador' | 'lista'

/** Una sesión planificada o una plantilla (`esPlantilla`). Las plantillas no se asignan: se copian. */
export interface SesionPlanificada {
  id: Id
  esquema: number
  entrenadorId: Id
  esPlantilla: boolean
  titulo: string
  subtitulo?: string | null
  modalidad: Modalidad
  foco?: string | null
  nivel?: Nivel | null
  instrucciones?: string | null
  bloques: Bloque[]
  estado: EstadoPlan
  /** Plantilla de la que salió, si salió de una. */
  plantillaOrigenId?: Id | null
  /** Simulación con reglas de una división: se configura, nunca se impone. */
  configuracionCarrera?: ConfiguracionCarrera | null
  creadaEn: string
  actualizadaEn: string
  version: number
}

/**
 * Datos de una simulación de carrera. Las cargas y alturas dependen de la
 * división y del reglamento vigente: el entrenador los carga a mano y la
 * app nunca los completa sola.
 */
export interface ConfiguracionCarrera {
  division?: string | null
  reglamento?: string | null
  notas?: string | null
}

/** Una sesión planificada asignada a un alumno en una fecha. */
export interface AsignacionHibrida {
  id: Id
  planId: Id
  clienteId: Id
  entrenadorId: Id
  fecha: FechaISO
  estado: 'programada' | 'cancelada'
  creadaEn: string
}

/** Objetivo competitivo del alumno: opcional, no hace falta para entrenar. */
export interface FichaCompetitiva {
  clienteId: Id
  objetivo?: string | null
  fechaPrevista?: FechaISO | null
  nivel?: Nivel | null
  division?: string | null
  notas?: string | null
  actualizadaEn: string
}

/** Movimiento de la biblioteca (híbrida o general). */
export type TipoMovimiento = 'carrera' | 'ergometro' | 'estacion' | 'fuerza' | 'movilidad'

export type UnidadPrincipal = 'metros' | 'repeticiones' | 'segundos'

export interface MovimientoBiblioteca {
  /** Id estable: las fotos y los pasos se vinculan con este id, nunca con el nombre. */
  id: Id
  nombre: string
  tipo: TipoMovimiento
  unidad: UnidadPrincipal
  equipamiento: string[]
  /** Lleva carga (se ofrece el campo de kilos). */
  conCarga: boolean
  instrucciones?: string | null
  /** Distancia o cantidad oficial de la competencia: dato de referencia, separado del objetivo de cada sesión. */
  referenciaCompetencia?: { valor: number; unidad: 'm' | 'reps'; tramos?: number } | null
  /** Video técnico, si existe. Sin video no se muestra ningún botón de reproducir. */
  videoUrl?: string | null
  /** Ejercicios generales: clave de su foto en la biblioteca de las rutinas. */
  claveFoto?: string | null
  origen: 'hibrido' | 'general'
}
