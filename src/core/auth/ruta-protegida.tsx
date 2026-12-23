import { Navigate, Outlet, useLocation } from 'react-router'
import { EstadoCarga, EstadoVacio } from '@/core/ui/estados'
import { useSesion } from './contexto'
import { SinFicha } from './sin-ficha'

/**
 * Ruta protegida. Es comodidad de navegación: lo que protege los datos es el
 * RLS de la base. Sin sesión → a ingresar; con otro rol → sin acceso.
 */
export function RutaProtegida({ roles }: { roles: string[] }) {
  const { sesion, cargando } = useSesion()
  const ubicacion = useLocation()

  if (cargando) {
    return (
      <div className="mx-auto max-w-md px-6 pt-16">
        <EstadoCarga etiqueta="Recuperando tu sesión" />
      </div>
    )
  }
  if (!sesion) return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname }} />
  if (!sesion.rol && sesion.motivoSinFicha) return <SinFicha />
  if (!sesion.rol || !roles.includes(sesion.rol)) {
    return (
      <div className="mx-auto max-w-md px-6 pt-16">
        <EstadoVacio titulo="Sin acceso" texto="Tu usuario no tiene acceso a esta sección." />
      </div>
    )
  }
  return <Outlet />
}
