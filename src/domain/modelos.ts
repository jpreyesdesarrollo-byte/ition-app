import type { FechaISO } from '@/lib/fechas'

/**
 * Entidades del producto. Reflejan el esquema de supabase/migrations, sin
 * depender de Supabase: la capa de datos traduce de las filas a estos tipos.
 */

export type Id = string

export type Rol = 'entrenador' | 'cliente'

/** Unidad por campo: nada de kilos o libras fijos en el código. */
export type UnidadCarga = 'kg' | 'lb'

export interface Perfil {
  id: Id
  nombre: string
  rol: Rol
}

export interface Cliente {
  id: Id
  entrenadorId: Id
  perfilId: Id | null
  nombre: string
  /** Objetivo que cargó el entrenador (columna clientes.objetivo). */
  objetivo?: string | null
}

export interface Ejercicio {
  id: Id
  /** null = biblioteca común de la plataforma. */
  entrenadorId: Id | null
  nombre: string
  grupoMuscular: string | null
  /** Clave de su foto en la biblioteca, si ya tiene una propia. */
  claveFoto?: string | null
}

/** Cómo se mide cada serie: por repeticiones o por tiempo (segundos). */
export type MedidaEjercicio = 'repeticiones' | 'tiempo'

export interface EjercicioAsignado {
  id: Id
  ejercicio: Pick<Ejercicio, 'id' | 'nombre' | 'claveFoto'>
  orden: number
  series: number
  repeticionesMin: number
  repeticionesMax: number
  descansoSegundos: number
  cargaSugerida: number | null
  unidadCarga: UnidadCarga | null
  /** Por defecto, repeticiones. Con «tiempo», cada serie dura `duracionSegundos`. */
  medida?: MedidaEjercicio
  duracionSegundos?: number | null
  /** Las repeticiones (o el tiempo) se cuentan por lado. */
  porLado?: boolean
  /** Por defecto, con peso. En falso, la serie no registra carga. */
  conPeso?: boolean
}

/**
 * Categoría visual de un entrenamiento: decide qué fotografía de la
 * biblioteca le corresponde. Se suman categorías a medida que llegan sus
 * fotos definitivas.
 */
export type CategoriaEntrenamiento = 'fuerza-tren-inferior' | 'fuerza-tren-superior' | 'fuerza-cuerpo-completo' | 'movilidad'

export interface DiaEntrenamiento {
  id: Id
  nombre: string
  enfoque: string
  /** Sin categoría (o sin foto en la biblioteca), se usa la foto de la rutina. */
  categoria?: CategoriaEntrenamiento | null
  /** Indicaciones del entrenador para este día (columna dias_entrenamiento.notas). */
  notas?: string | null
  ejercicios: EjercicioAsignado[]
}

export interface PlantillaRutina {
  id: Id
  nombre: string
  descripcion: string
  /** Ruta de la foto (bucket o /media). null = sin foto todavía. */
  foto: string | null
  dias: DiaEntrenamiento[]
}

/** Día de la semana ISO: 1 = lunes … 7 = domingo. */
export type DiaSemana = 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface AsignacionRutina {
  id: Id
  clienteId: Id
  plantilla: PlantillaRutina
  fechaInicio: FechaISO
  fechaFin: FechaISO | null
  estado: 'activa' | 'pausada' | 'finalizada'
  /** Qué día de la plantilla toca cada día de la semana. */
  calendario: { diaSemana: DiaSemana; diaId: Id }[]
  /**
   * Quién la eligió: el profe (por defecto), el socio desde el catálogo de planes,
   * o un entrenamiento suelto (no es una asignación: se arma para entrenarlo y registrarlo).
   */
  origen?: 'profe' | 'socio' | 'suelto'
  /**
   * Cómo la sigue el socio (0030 del panel): en orden (el día que sigue al último)
   * o con días fijos (el calendario). Sin el campo: días fijos si hay calendario.
   */
  seguimiento?: 'orden' | 'dias_fijos'
}

export type EstadoSesion = 'en_curso' | 'completada' | 'abandonada'

export interface SesionEntrenamiento {
  id: Id
  clienteId: Id
  asignacionId: Id | null
  diaId: Id | null
  fecha: FechaISO
  estado: EstadoSesion
}

export interface SerieRegistrada {
  id: Id
  sesionId: Id
  ejercicioId: Id
  numero: number
  repeticiones: number | null
  carga: number | null
  unidadCarga: UnidadCarga | null
  completada: boolean
}

export interface Medicion {
  id: Id
  clienteId: Id
  tipo: string
  valor: number
  unidad: string
  medidaEn: string
}
