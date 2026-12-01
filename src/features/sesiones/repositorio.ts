import type { Id } from '@/domain/modelos'
import type { SesionActiva } from '@/domain/sesion-activa'
import type { FechaISO } from '@/lib/fechas'

export interface RepositorioSesiones {
  /** Fechas (AAAA-MM-DD) con una sesión completada dentro del rango, inclusive. */
  fechasCompletadas(clienteId: Id, desde: FechaISO, hasta: FechaISO): Promise<FechaISO[]>
  /** Fechas con una sesión empezada y sin terminar (estado en_curso) dentro del rango. */
  fechasEnCurso(clienteId: Id, desde: FechaISO, hasta: FechaISO): Promise<FechaISO[]>
  /** Sesiones completadas, con sus series, dentro del rango (para Progreso). */
  historial(clienteId: Id, desde: FechaISO, hasta: FechaISO): Promise<SesionActiva[]>
}

export const clavesSesiones = {
  completadas: (clienteId: Id, desde: FechaISO, hasta: FechaISO) => ['sesiones', 'completadas', clienteId, desde, hasta] as const,
  enCurso: (clienteId: Id, desde: FechaISO, hasta: FechaISO) => ['sesiones', 'en-curso', clienteId, desde, hasta] as const,
  historial: (clienteId: Id) => ['sesiones', 'historial', clienteId] as const,
}
