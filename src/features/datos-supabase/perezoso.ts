import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido } from '@/features/hibrido/repositorio'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'

/**
 * Los repositorios de la base se cargan recién cuando una pantalla pide algo:
 * así el arranque no descarga supabase-js antes de tiempo. Lo del celular
 * (sesiones guardadas, bloques) no depende de la red y se crea al toque.
 */
export function crearRepositoriosPerezosos(): Repositorios {
  let cargados: Promise<Repositorios> | null = null
  const repos = () =>
    (cargados ??= Promise.all([import('./repositorios'), import('@/core/supabase/cliente')]).then(([m, c]) =>
      m.crearRepositoriosSupabase(c.obtenerSupabase()),
    ))
  return {
    sesionesLocales: crearAlmacenSesiones(),
    hibrido: crearRepositorioHibrido({
      movimientos: async () => [...MOVIMIENTOS_HIBRIDOS],
      entrenadorDelPerfil: async () => null,
      clientesDelEntrenador: async () => [],
    }),
    clientes: { clienteDelPerfil: async (...a) => (await repos()).clientes.clienteDelPerfil(...a) },
    asignaciones: { delCliente: async (...a) => (await repos()).asignaciones.delCliente(...a) },
    catalogo: {
      catalogo: async () => (await repos()).catalogo.catalogo(),
      elegirPlan: async (...a) => (await repos()).catalogo.elegirPlan(...a),
      ejercicios: async () => (await repos()).catalogo.ejercicios(),
    },
    socio: {
      datos: async () => (await repos()).socio.datos(),
      codigoQr: async () => (await repos()).socio.codigoQr(),
    },
    sesiones: {
      historial: async (...a) => (await repos()).sesiones.historial(...a),
      fechasCompletadas: async (...a) => (await repos()).sesiones.fechasCompletadas(...a),
      fechasEnCurso: async (...a) => (await repos()).sesiones.fechasEnCurso(...a),
      subir: async (...a) => (await repos()).sesiones.subir!(...a),
    },
  }
}
