import { useQuery } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import type { FechaISO } from '@/lib/fechas'
import { esSuelto } from '../catalogo/convertir'
import { useRepositorios } from '../repositorios'
import { clavesSesiones } from './repositorio'

/**
 * Las fechas combinan lo que informa el repositorio (servidor o demo) con
 * las sesiones registradas en este dispositivo, que todavía pueden no haber
 * llegado al servidor. Los entrenamientos sueltos no marcan el día: el
 * entrenamiento de la rutina sigue pendiente.
 */
export function useFechasCompletadas(clienteId: Id | undefined, desde: FechaISO, hasta: FechaISO) {
  const { sesiones, sesionesLocales } = useRepositorios()
  return useQuery({
    queryKey: clavesSesiones.completadas(clienteId ?? '', desde, hasta),
    queryFn: async () => {
      const [remotas, locales] = await Promise.all([
        sesiones.fechasCompletadas(clienteId as Id, desde, hasta),
        sesionesLocales.entreFechas(clienteId as Id, desde, hasta),
      ])
      return [...new Set([...remotas, ...locales.filter((s) => s.estado === 'completada' && !esSuelto(s.asignacionId)).map((s) => s.fecha)])]
    },
    enabled: !!clienteId,
    select: (fechas) => new Set(fechas),
  })
}

export function useFechasEnCurso(clienteId: Id | undefined, desde: FechaISO, hasta: FechaISO) {
  const { sesiones, sesionesLocales } = useRepositorios()
  return useQuery({
    queryKey: clavesSesiones.enCurso(clienteId ?? '', desde, hasta),
    queryFn: async () => {
      const [remotas, locales] = await Promise.all([
        sesiones.fechasEnCurso(clienteId as Id, desde, hasta),
        sesionesLocales.entreFechas(clienteId as Id, desde, hasta),
      ])
      return [...new Set([...remotas, ...locales.filter((s) => s.estado === 'en_curso' && !esSuelto(s.asignacionId)).map((s) => s.fecha)])]
    },
    enabled: !!clienteId,
    select: (fechas) => new Set(fechas),
  })
}
