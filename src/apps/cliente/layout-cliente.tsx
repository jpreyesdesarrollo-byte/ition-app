import * as React from 'react'
import { Outlet, useLocation } from 'react-router'
import { ChartNoAxesColumnIncreasing, Dumbbell, House, QrCode, UserRound } from 'lucide-react'
import { BarraInferior, type ItemNavegacion } from '@/core/ui/barra-inferior'
import { AvisoSinConexion, EstadoCarga } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { PantallaAnimada } from '@/core/tacto/pantalla-animada'
import { esPestana } from './pestanas'

const NAVEGACION: ItemNavegacion[] = [
  { a: '/cliente', etiqueta: 'Inicio', icono: House, exacta: true, rellenoActivo: true },
  { a: '/cliente/entrenamientos', etiqueta: 'Entrenar', icono: Dumbbell, claseIcono: 'rotate-45' },
  { a: '/cliente/acceso', etiqueta: 'Acceso', icono: QrCode },
  { a: '/cliente/progreso', etiqueta: 'Progreso', icono: ChartNoAxesColumnIncreasing },
  { a: '/cliente/perfil', etiqueta: 'Perfil', icono: UserRound },
]

/** Experiencia del cliente: pensada para el celular, centrada en pantallas grandes. */
export default function LayoutCliente() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()

  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4">
        {!enLinea && <AvisoSinConexion />}
        <main className="pb-nav pt-4">
          <LimiteErrores clave={pathname}>
            <React.Suspense fallback={<EstadoCarga />}>
              <PantallaAnimada clave={pathname} aPestana={esPestana(pathname)}>
                <Outlet />
              </PantallaAnimada>
            </React.Suspense>
          </LimiteErrores>
        </main>
      </div>
      <BarraInferior items={NAVEGACION} />
    </div>
  )
}
