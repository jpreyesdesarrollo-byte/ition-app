import type { DiaEntrenamiento } from '@/domain/modelos'
import type { ItemCatalogo } from '@/features/catalogo/convertir'
import { ZONAS, type Equipo, type Zona } from './modelos'

export interface FiltroRutinas {
  zonas: readonly Zona[]
  minutos: number
  equipo: Equipo
}

export interface RutinaFiltrada {
  item: ItemCatalogo
  /** No entra en el tiempo elegido: se muestra porque no había otra. */
  masLarga: boolean
}

/** «Sala completa» admite todo; «Solo mancuernas», también lo que es sin equipo. */
function equipoSirve(rutina: string | undefined, elegido: Equipo): boolean {
  if (elegido === 'sala') return true
  if (elegido === 'mancuernas') return rutina === 'mancuernas' || rutina === 'sin_equipo'
  return rutina === 'sin_equipo'
}

const cubre = (item: ItemCatalogo, zonas: readonly Zona[]) => zonas.filter((z) => item.zonas?.includes(z)).length

/**
 * Las rutinas del club que sirven para lo elegido: tocan alguna zona, entran en
 * el tiempo (hasta 5 minutos más) y se hacen con ese equipo. Primero las que
 * cubren más zonas elegidas, después las más cercanas al tiempo. Si no entra
 * ninguna, las tres más cortas que sí sirven por zona y equipo, marcadas.
 */
export function filtrarRutinas(sueltos: readonly ItemCatalogo[], f: FiltroRutinas): RutinaFiltrada[] {
  const sirven = sueltos.filter((s) => cubre(s, f.zonas) > 0 && equipoSirve(s.equipo, f.equipo))
  const enTiempo = sirven.filter((s) => (s.minutos ?? 0) <= f.minutos + 5)
  if (enTiempo.length) {
    return [...enTiempo]
      .sort((a, b) => cubre(b, f.zonas) - cubre(a, f.zonas)
        || Math.abs((a.minutos ?? 0) - f.minutos) - Math.abs((b.minutos ?? 0) - f.minutos)
        || a.nombre.localeCompare(b.nombre, 'es'))
      .map((item) => ({ item, masLarga: false }))
  }
  return [...sirven]
    .sort((a, b) => (a.minutos ?? 0) - (b.minutos ?? 0) || a.nombre.localeCompare(b.nombre, 'es'))
    .slice(0, 3)
    .map((item) => ({ item, masLarga: true }))
}

/** Cuántas rutinas del club hay de cada zona. */
export function rutinasPorZona(sueltos: readonly ItemCatalogo[]): Record<Zona, number> {
  return Object.fromEntries(ZONAS.map((z) => [z.id, sueltos.filter((s) => s.zonas?.includes(z.id)).length])) as Record<Zona, number>
}

/** Zonas de un día de la rutina del profe, por su categoría visual (la app no tiene el grupo de cada ejercicio). */
const ZONAS_DE_CATEGORIA: Record<string, Zona[]> = {
  'fuerza-tren-inferior': ['piernas', 'gluteos'],
  'fuerza-tren-superior': ['pecho', 'espalda', 'hombros', 'brazos'],
  'fuerza-cuerpo-completo': ['piernas', 'pecho', 'espalda'],
  movilidad: ['movilidad', 'core'],
}
export function zonasDeDia(dia: Pick<DiaEntrenamiento, 'categoria'>): Zona[] {
  return dia.categoria ? (ZONAS_DE_CATEGORIA[dia.categoria] ?? []) : []
}
