import type { Id } from '@/domain/modelos'
import type { EjercicioBiblioteca } from '@/features/biblioteca/modelos'
import type { Catalogo } from './convertir'

/**
 * Planes precargados y entrenamientos sueltos del gimnasio (0027 del panel).
 * Con la base real: mi_app() → catalogo y elegir_mi_plan(rutina).
 */
export interface RepositorioCatalogo {
  catalogo(): Promise<Catalogo>
  /**
   * El socio elige un plan del catálogo. Reemplaza el que había elegido antes.
   * Con rutina del profe, se rechaza: «Tu profe ya te armó una rutina.»
   */
  elegirPlan(clienteId: Id, planId: Id): Promise<void>
  /** La biblioteca de ejercicios del club (0031 del panel: mi_app() → ejercicios). */
  ejercicios(): Promise<EjercicioBiblioteca[]>
}

export const clavesCatalogo = {
  catalogo: () => ['catalogo'] as const,
  ejercicios: () => ['catalogo', 'ejercicios'] as const,
}
