import type { AsignacionRutina, EjercicioAsignado, Id } from '@/domain/modelos'
import { normalizar } from './buscar'
import type { EjercicioBiblioteca, Zona } from './modelos'

/** «Cortas, para hoy»: las del club de hasta `maxMinutos`, de la más corta a la más larga. */
export function cortasDelClub<T extends { minutos?: number | null }>(sueltos: readonly T[], maxMinutos = 30, cuantas = 6): T[] {
  return sueltos
    .filter((s) => typeof s.minutos === 'number' && s.minutos > 0 && s.minutos <= maxMinutos)
    .map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.minutos! - b.s.minutos! || a.i - b.i)
    .slice(0, cuantas)
    .map(({ s }) => s)
}

/** La foto de una zona: la de un ejercicio de la biblioteca de esa zona (así cada zona tiene la suya). */
export function claveFotoDeZona(ejercicios: readonly { grupo: string; media: string | null }[], zona: Zona): string | null {
  return ejercicios.find((e) => e.grupo === zona && e.media)?.media ?? null
}

export interface EnTuRutina {
  diaId: Id
  diaNombre: string
  /** Posición del día (1 = el primero). */
  numero: number
  total: number
  item: EjercicioAsignado
}

/** Dónde está un ejercicio en la rutina del socio: el primer día que lo tiene, por nombre. */
export function enTuRutina(a: AsignacionRutina, nombre: string): EnTuRutina | null {
  const buscado = normalizar(nombre)
  const dias = a.plantilla.dias
  for (const [i, d] of dias.entries()) {
    const item = d.ejercicios.find((e) => normalizar(e.ejercicio.nombre) === buscado)
    if (item) return { diaId: d.id, diaNombre: d.nombre, numero: i + 1, total: dias.length, item }
  }
  return null
}

/**
 * La ficha de la biblioteca de un ejercicio de la rutina: por nombre (sin tildes
 * ni mayúsculas) y, si no coincide, por la foto. Sin ficha, null.
 */
export function fichaDeBiblioteca(
  ejercicios: readonly EjercicioBiblioteca[],
  nombre: string,
  claveFoto: string | null | undefined,
): EjercicioBiblioteca | null {
  const buscado = normalizar(nombre)
  return ejercicios.find((e) => normalizar(e.nombre) === buscado) ?? (claveFoto ? ejercicios.find((e) => e.media === claveFoto) : undefined) ?? null
}
