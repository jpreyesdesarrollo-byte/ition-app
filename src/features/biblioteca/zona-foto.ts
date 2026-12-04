import type { CategoriaEntrenamiento } from '@/domain/modelos'
import type { Zona } from './modelos'

/** La foto de cada zona sale de la biblioteca de fotos por categoría. */
export const ZONA_FOTO: Record<Zona, CategoriaEntrenamiento> = {
  piernas: 'fuerza-tren-inferior',
  gluteos: 'fuerza-tren-inferior',
  pecho: 'fuerza-tren-superior',
  espalda: 'fuerza-tren-superior',
  hombros: 'fuerza-tren-superior',
  brazos: 'fuerza-tren-superior',
  core: 'fuerza-cuerpo-completo',
  cardio: 'fuerza-cuerpo-completo',
  movilidad: 'movilidad',
}
