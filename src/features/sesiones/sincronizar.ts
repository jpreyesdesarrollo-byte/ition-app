import type { Id } from '@/domain/modelos'
import type { SesionActiva } from '@/domain/sesion-activa'
import { datosParaRegistrar } from '@/features/datos-supabase/convertir'
import type { AlmacenSesiones } from './almacen-local'

export type DatosSesion = ReturnType<typeof datosParaRegistrar>

/** La base acepta sesiones de los últimos 14 días (0013 del panel); se deja un margen. */
const LIMITE_MS = 13.5 * 24 * 60 * 60 * 1000
/** Recién terminada, la sensación se elige en el resumen: se le da un rato antes de subirla. */
const ESPERA_SENSACION_MS = 10 * 60 * 1000

/** Rechazos de la base por los datos (código 22023): reintentar no los arregla. */
const esRechazoDeDatos = (e: unknown) => typeof e === 'object' && e !== null && (e as { code?: string }).code === '22023'

/**
 * Sube a la base lo entrenado en el celular que todavía no subió. Cada sesión
 * viaja con su id como clave: si se corta la conexión y se reintenta, la base
 * no la duplica. Sin conexión (o sin ficha activa) se detiene y queda para la próxima.
 */
export async function sincronizarSesiones(
  almacen: AlmacenSesiones,
  clienteId: Id,
  enviar: (datos: DatosSesion) => Promise<void>,
  ahora: Date = new Date(),
): Promise<{ subidas: number; pendientes: number }> {
  const porSubir = (await almacen.entreFechas(clienteId, '0000-01-01', '9999-12-31'))
    .filter((s) => s.estado === 'completada' && !s.sincronizada)
    .sort((a, b) => (a.finalizadaEn ?? a.actualizadaEn).localeCompare(b.finalizadaEn ?? b.actualizadaEn))
  const marcar = (s: SesionActiva) => almacen.guardar({ ...s, sincronizada: true })
  let subidas = 0
  let esperando = 0
  for (let i = 0; i < porSubir.length; i++) {
    const s = porSubir[i]!
    const hace = ahora.getTime() - new Date(s.finalizadaEn ?? s.actualizadaEn).getTime()
    if (hace > LIMITE_MS) {
      await marcar(s)
      continue
    }
    if (!s.sensacion && hace < ESPERA_SENSACION_MS) {
      esperando++
      continue
    }
    try {
      await enviar(datosParaRegistrar(s))
      await marcar(s)
      subidas++
    } catch (e) {
      if (esRechazoDeDatos(e)) {
        await marcar(s)
        continue
      }
      return { subidas, pendientes: esperando + porSubir.length - i }
    }
  }
  return { subidas, pendientes: esperando }
}
