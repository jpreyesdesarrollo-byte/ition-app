import type { AsignacionRutina, CategoriaEntrenamiento, DiaEntrenamiento, EjercicioAsignado, Id, MedidaEjercicio, PlantillaRutina } from '@/domain/modelos'
import type { FechaISO } from '@/lib/fechas'

/**
 * El catálogo de planes y entrenamientos sueltos, como lo entrega la base en
 * mi_app() → catalogo (0027 del panel). En la demo sale de src/demo/catalogo.json.
 */
export interface ItemCatalogoEjercicio {
  ejercicio: string
  grupo: string
  equipo: string
  media: string | null
  series: number
  reps: string
  descanso: number | null
  nota: string | null
}

export interface ItemCatalogo {
  id: Id
  clave?: string | null
  nombre: string
  objetivo: string | null
  nivel: 'inicial' | 'intermedio' | 'avanzado' | string
  minutos: number | null
  notas: string | null
  /** Solo en los planes: cuántos días tiene la primera semana. */
  dias_semana?: number
  /** Zonas que trabaja y equipo que necesita (0031 del panel; los calcula la base). */
  zonas?: string[]
  equipo?: 'sala' | 'mancuernas' | 'sin_equipo' | string
  dias: { semana: number; dia: number; nombre: string | null; items: ItemCatalogoEjercicio[] }[]
}

export interface Catalogo {
  planes: ItemCatalogo[]
  sueltos: ItemCatalogo[]
}

/** «8-12», «15», «10 por lado», «30 s», «12 min», «20 s por lado». */
export function medidaDeReps(reps: string): {
  medida: MedidaEjercicio
  repeticionesMin: number
  repeticionesMax: number
  duracionSegundos: number | null
  porLado: boolean
} {
  const texto = reps.trim().toLowerCase()
  const porLado = /por lado|c\/l/.test(texto)
  const tiempo = texto.match(/^(\d+)\s*(s|min)\b/)
  if (tiempo) {
    const segundos = Number(tiempo[1]) * (tiempo[2] === 'min' ? 60 : 1)
    return { medida: 'tiempo', repeticionesMin: 1, repeticionesMax: 1, duracionSegundos: segundos, porLado }
  }
  const rango = texto.match(/^(\d+)(?:\s*-\s*(\d+))?/)
  const min = rango ? Number(rango[1]) : 10
  const max = rango?.[2] ? Number(rango[2]) : min
  return { medida: 'repeticiones', repeticionesMin: min, repeticionesMax: max, duracionSegundos: null, porLado }
}

const SIN_PESO_EQUIPO = new Set(['peso_corporal', 'otro', 'banda'])
const SIN_PESO_GRUPO = new Set(['cardio', 'movilidad'])
const INFERIOR = new Set(['piernas', 'gluteos'])
const SUPERIOR = new Set(['pecho', 'espalda', 'hombros', 'brazos'])

/** La categoría de la foto del día, según los grupos que trabaja. */
export function categoriaDeDia(items: ItemCatalogoEjercicio[]): CategoriaEntrenamiento {
  const n = items.length || 1
  const cuenta = (g: Set<string>) => items.filter((i) => g.has(i.grupo)).length
  if (cuenta(new Set(['movilidad'])) / n >= 0.5) return 'movilidad'
  if (cuenta(INFERIOR) / n >= 0.6) return 'fuerza-tren-inferior'
  if (cuenta(SUPERIOR) / n >= 0.6) return 'fuerza-tren-superior'
  return 'fuerza-cuerpo-completo'
}

const ENFOQUE: Record<CategoriaEntrenamiento, string> = {
  'fuerza-tren-inferior': 'Tren inferior',
  'fuerza-tren-superior': 'Tren superior',
  'fuerza-cuerpo-completo': 'Cuerpo completo',
  movilidad: 'Movilidad',
}

/** Un plan o un suelto del catálogo como rutina de la app (los ids son estables). */
export function plantillaDeCatalogo(item: ItemCatalogo): PlantillaRutina {
  const dias: DiaEntrenamiento[] = item.dias
    .filter((d) => d.semana === 1)
    .sort((a, b) => a.dia - b.dia)
    .map((d) => {
      const diaId = `${item.id}-d${d.dia}`
      const categoria = categoriaDeDia(d.items)
      return {
        id: diaId,
        nombre: d.nombre || `Día ${d.dia}`,
        enfoque: ENFOQUE[categoria],
        categoria,
        notas: null,
        ejercicios: d.items.map((i, n): EjercicioAsignado => {
          const m = medidaDeReps(i.reps)
          return {
            id: `${diaId}-e${n + 1}`,
            ejercicio: { id: i.media ?? i.ejercicio, nombre: i.ejercicio, claveFoto: i.media },
            orden: n + 1,
            series: i.series,
            repeticionesMin: m.repeticionesMin,
            repeticionesMax: m.repeticionesMax,
            descansoSegundos: i.descanso ?? 60,
            cargaSugerida: null,
            unidadCarga: 'kg',
            medida: m.medida,
            duracionSegundos: m.duracionSegundos,
            porLado: m.porLado,
            conPeso: !SIN_PESO_EQUIPO.has(i.equipo) && !SIN_PESO_GRUPO.has(i.grupo),
          }
        }),
      }
    })
  return { id: item.id, nombre: item.nombre, descripcion: item.objetivo ?? '', foto: null, dias }
}

/** Los entrenamientos sueltos se entrenan como una asignación más, con este id. */
export const idDeSuelto = (sueltoId: Id): Id => `suelto:${sueltoId}`
export const esSuelto = (asignacionId: Id | null | undefined): boolean => !!asignacionId?.startsWith('suelto:')

/** Un suelto armado para entrenarlo hoy. No se guarda como asignación. */
export function asignacionDeSuelto(item: ItemCatalogo, clienteId: Id, hoy: FechaISO): AsignacionRutina {
  return {
    id: idDeSuelto(item.id),
    clienteId,
    plantilla: plantillaDeCatalogo(item),
    fechaInicio: hoy,
    fechaFin: null,
    estado: 'activa',
    calendario: [],
    origen: 'suelto',
  }
}
