import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRepositorios } from '../repositorios'
import { clavesSocio } from './repositorio'

/** Nombre, plan, profe y cuota del socio. */
export function useDatosSocio() {
  const { socio } = useRepositorios()
  return useQuery({ queryKey: clavesSocio.datos(), queryFn: () => socio.datos() })
}

/** El QR de la entrada de esta ventana de 30 s: al cambiar la ventana se pide el siguiente. */
export function useCodigoQr(ventana: number) {
  const { socio } = useRepositorios()
  return useQuery({
    queryKey: [...clavesSocio.qr(), ventana],
    queryFn: () => socio.codigoQr(),
    placeholderData: keepPreviousData,
    staleTime: 25_000,
    retry: 2,
  })
}
