import { useQuery } from '@tanstack/react-query'
import type { Id } from '@/domain/modelos'
import type { SesionActiva } from '@/domain/sesion-activa'
import { useRepositorios } from '../repositorios'
import { useHistorial } from './usar-historial'

/**
 * Las sesiones del alumno que importan para su planificación: las
 * completadas (servidor + dispositivo) y las que están en curso en este
 * dispositivo. Las descartadas no cuentan.
 */
export function useSesionesDelAlumno(clienteId: Id | undefined) {
  const { sesionesLocales } = useRepositorios()
  const historial = useHistorial(clienteId)
  const enCurso = useQuery({
    queryKey: ['sesiones', 'en-curso-local', clienteId ?? ''],
    queryFn: async () => (await sesionesLocales.entreFechas(clienteId as Id, '0000-01-01', '9999-12-31')).filter((s) => s.estado === 'en_curso'),
    enabled: !!clienteId,
  })
  const datos: SesionActiva[] | undefined = historial.data && enCurso.data ? [...historial.data, ...enCurso.data] : undefined
  return {
    data: datos,
    isPending: historial.isPending || enCurso.isPending,
    isError: historial.isError || enCurso.isError,
    refetch: () => {
      void historial.refetch()
      void enCurso.refetch()
    },
  }
}
