import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido, type RepositorioHibrido } from '@/features/hibrido/repositorio'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones, type AlmacenSesiones } from '@/features/sesiones/almacen-local'
import { aFechaISO } from '@/lib/fechas'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from './datos'
import { ENTRENADOR_DEMO_ID, movimientosGeneralesDemo, OTROS_CLIENTES_DEMO, PERFIL_ENTRENADOR_DEMO, sembrarHibridoDemo } from './hibrido'
import { historialDemo } from './historial'

/**
 * Repositorios del modo demostración: leen los datos ficticios en memoria.
 * No hay red ni servidor. Lo que se entrena sí queda guardado en el
 * dispositivo (IndexedDB), igual que en la app real.
 */
export function crearRepositoriosDemo(
  opciones: {
    hoy?: () => Date
    sinAsignaciones?: boolean
    sinHistorial?: boolean
    sesionesLocales?: AlmacenSesiones
    hibrido?: RepositorioHibrido
    /** Sin la sesión híbrida de ejemplo (para revisar los estados vacíos). */
    sinHibrido?: boolean
  } = {},
): Repositorios {
  const hoy = opciones.hoy ?? (() => new Date())
  const asignaciones = opciones.sinAsignaciones ? [] : ASIGNACIONES_DEMO
  // Sin historial: un alumno que recién empieza (la rutina arranca hoy).
  const asignacionesDelAlumno = opciones.sinHistorial ? asignaciones.map((a) => ({ ...a, fechaInicio: aFechaISO(hoy()) })) : asignaciones
  const historial = (clienteId: string, desde: string, hasta: string) =>
    clienteId !== CLIENTE_DEMO.id || opciones.sinHistorial
      ? []
      : historialDemo(hoy(), asignaciones).filter((s) => s.fecha >= desde && s.fecha <= hasta)

  const generales = movimientosGeneralesDemo()
  return {
    sesionesLocales: opciones.sesionesLocales ?? crearAlmacenSesiones(),
    hibrido:
      opciones.hibrido ??
      crearRepositorioHibrido({
        movimientos: async () => [...MOVIMIENTOS_HIBRIDOS, ...generales],
        entrenadorDelPerfil: async (perfilId) => (perfilId === PERFIL_ENTRENADOR_DEMO.usuarioId ? ENTRENADOR_DEMO_ID : null),
        clientesDelEntrenador: async (entrenadorId) => (entrenadorId === ENTRENADOR_DEMO_ID ? [CLIENTE_DEMO, ...OTROS_CLIENTES_DEMO] : []),
        ...(opciones.sinHibrido || opciones.sinHistorial ? {} : { preparar: (repo: RepositorioHibrido) => sembrarHibridoDemo(repo, hoy()) }),
      }),
    clientes: {
      async clienteDelPerfil(perfilId) {
        return perfilId === CLIENTE_DEMO.perfilId ? CLIENTE_DEMO : null
      },
    },
    asignaciones: {
      async delCliente(clienteId) {
        return asignacionesDelAlumno.filter((a) => a.clienteId === clienteId)
      },
    },
    sesiones: {
      // Las fechas completadas salen del mismo historial ficticio que usa Progreso.
      async fechasCompletadas(clienteId, desde, hasta) {
        return [...new Set(historial(clienteId, desde, hasta).map((s) => s.fecha))]
      },
      async historial(clienteId, desde, hasta) {
        return historial(clienteId, desde, hasta)
      },
      // La demo no simula sesiones empezadas: el estado «en curso» aparece
      // cuando exista el registro real de entrenamientos.
      async fechasEnCurso() {
        return []
      },
    },
  }
}
