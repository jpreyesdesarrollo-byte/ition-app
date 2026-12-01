import { abrirBaseLocal, type BaseLocal } from '@/core/almacen/indexeddb'
import type { Id } from '@/domain/modelos'
import { sugerenciasDeSesion, ultimaCompletada, type SesionActiva, type Sugerencias } from '@/domain/sesion-activa'
import type { FechaISO } from '@/lib/fechas'

/**
 * Sesiones de entrenamiento guardadas en el dispositivo (IndexedDB).
 *
 * Es la fuente de verdad mientras se entrena: cada cambio se guarda acá.
 * Las sesiones con `sincronizada: false` son las que el sincronizador
 * enviará a Supabase cuando exista (contratos en domain/offline).
 */
export interface AlmacenSesiones {
  obtener(id: Id): Promise<SesionActiva | null>
  guardar(sesion: SesionActiva): Promise<void>
  /** La sesión en curso de ese día de entrenamiento en esa fecha, si hay una. */
  enCurso(clienteId: Id, asignacionId: Id, diaId: Id, fecha: FechaISO): Promise<SesionActiva | null>
  /** Sesiones de un cliente entre dos fechas (inclusive). */
  entreFechas(clienteId: Id, desde: FechaISO, hasta: FechaISO): Promise<SesionActiva[]>
  /** Valores de la última sesión completada de ese día de entrenamiento. */
  /** La última sesión completada de ese día de rutina en este dispositivo. */
  ultimaCompletada(clienteId: Id, diaId: Id): Promise<SesionActiva | null>
  sugerencias(clienteId: Id, diaId: Id): Promise<Sugerencias>
}

const ALMACEN = 'sesiones'

export function crearAlmacenSesiones(base: BaseLocal = abrirBaseLocalDeEntrenamiento()): AlmacenSesiones {
  return {
    obtener: (id) => base.obtener<SesionActiva>(ALMACEN, id),
    guardar: (s) => base.guardar(ALMACEN, s),
    async enCurso(clienteId, asignacionId, diaId, fecha) {
      const delDia = await base.porIndice<SesionActiva>(ALMACEN, 'porDia', [clienteId, diaId])
      return (
        delDia
          .filter((s) => s.estado === 'en_curso' && s.asignacionId === asignacionId && s.fecha === fecha)
          .sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0] ?? null
      )
    },
    entreFechas(clienteId, desde, hasta) {
      return base.porIndice<SesionActiva>(ALMACEN, 'porFecha', IDBKeyRange.bound([clienteId, desde], [clienteId, hasta]))
    },
    async ultimaCompletada(clienteId, diaId) {
      return ultimaCompletada(await base.porIndice<SesionActiva>(ALMACEN, 'porDia', [clienteId, diaId]))
    },
    async sugerencias(clienteId, diaId) {
      return sugerenciasDeSesion(await this.ultimaCompletada(clienteId, diaId))
    },
  }
}

export function abrirBaseLocalDeEntrenamiento(): BaseLocal {
  return abrirBaseLocal('ition', 1, [
    {
      nombre: ALMACEN,
      clave: 'id',
      indices: [
        { nombre: 'porDia', clave: ['clienteId', 'diaId'] },
        { nombre: 'porFecha', clave: ['clienteId', 'fecha'] },
      ],
    },
  ])
}
