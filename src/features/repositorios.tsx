import * as React from 'react'
import type { RepositorioAsignaciones } from './asignaciones/repositorio'
import type { RepositorioCatalogo } from './catalogo/repositorio'
import type { RepositorioClientes } from './clientes/repositorio'
import type { RepositorioHibrido } from './hibrido/repositorio'
import type { AlmacenSesiones } from './sesiones/almacen-local'
import type { RepositorioSesiones } from './sesiones/repositorio'

/**
 * Acceso a datos de las features. Cada feature define su contrato y la app
 * elige la implementación: hoy, la de demostración; después, la de Supabase.
 * Las pantallas nunca saben de dónde vienen los datos.
 */
export interface Repositorios {
  clientes: RepositorioClientes
  asignaciones: RepositorioAsignaciones
  sesiones: RepositorioSesiones
  /** Sesiones registradas en este dispositivo (IndexedDB), con o sin conexión. */
  sesionesLocales: AlmacenSesiones
  /** Entrenamiento por bloques (híbrido): planes, asignaciones, ejecuciones y objetivos. */
  hibrido: RepositorioHibrido
  /** Planes precargados y entrenamientos sueltos del gimnasio. */
  catalogo: RepositorioCatalogo
}

const Contexto = React.createContext<Repositorios | null>(null)

export function RepositoriosProvider({ valor, children }: { valor: Repositorios; children: React.ReactNode }) {
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useRepositorios(): Repositorios {
  const ctx = React.useContext(Contexto)
  if (!ctx) throw new Error('useRepositorios tiene que usarse dentro de RepositoriosProvider.')
  return ctx
}
