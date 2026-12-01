import { useQuery } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import type { SesionActiva } from '@/domain/sesion-activa'
import { aFechaISO } from '@/lib/fechas'
import { useRepositorios } from '../repositorios'
import { clavesSesiones } from './repositorio'

const DESDE_SIEMPRE = '0000-01-01'

/**
 * Sesiones completadas del alumno: las del repositorio (servidor o demo) y
 * las de este dispositivo, que todavía pueden no haber subido. Si una
 * sesión está en los dos lados, vale la versión más nueva. Sin conexión,
 * alcanza con las locales.
 */
export function useHistorial(clienteId: Id | undefined) {
  const { sesiones, sesionesLocales } = useRepositorios()
  return useQuery({
    queryKey: clavesSesiones.historial(clienteId ?? ''),
    queryFn: async () => {
      const hasta = aFechaISO(new Date())
      const [remotas, locales] = await Promise.all([
        sesiones.historial(clienteId as Id, DESDE_SIEMPRE, hasta).catch(() => [] as SesionActiva[]),
        sesionesLocales.entreFechas(clienteId as Id, DESDE_SIEMPRE, hasta),
      ])
      const porId = new Map<Id, SesionActiva>()
      for (const s of [...remotas, ...locales]) {
        const previa = porId.get(s.id)
        if (!previa || s.version > previa.version) porId.set(s.id, s)
      }
      return [...porId.values()].filter((s) => s.estado === 'completada')
    },
    enabled: !!clienteId,
  })
}
