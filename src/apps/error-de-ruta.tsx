import * as React from 'react'
import { useRouteError } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { esErrorDeVersionVieja, recargarPorVersionNueva } from '@/lib/version-nueva'

/**
 * Lo que se ve si una pantalla falla al abrirse, en lugar del cartel en inglés de React Router.
 * Si la falla es porque se publicó una versión nueva, recarga una vez y no muestra nada más.
 */
/** Esta carga de la página ya pidió recargar (la pantalla de error puede montarse más de una vez). */
let recargaPedida = false

export function ErrorDeRuta({ recargar = () => window.location.reload() }: { recargar?: () => void }) {
  const error = useRouteError()
  const versionVieja = esErrorDeVersionVieja(error)
  const [recargando] = React.useState(() => {
    if (!versionVieja) return false
    if (!recargaPedida) recargaPedida = recargarPorVersionNueva(recargar)
    return recargaPedida
  })

  if (recargando) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
        <p role="status" className="text-center text-[15px] text-tinta-suave">
          Actualizando la app…
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-6">
      <h1 className="font-display text-[28px] leading-tight font-normal">Algo no salió bien</h1>
      <p className="text-[15px] text-tinta-suave">Volvé a cargar la app para seguir.</p>
      <div className="mt-3 flex gap-2.5">
        <Boton className="flex-1" onClick={recargar}>
          Volver a cargar
        </Boton>
        <Boton variante="secundario" className="flex-1" onClick={() => window.location.assign(window.location.pathname)}>
          Ir al inicio
        </Boton>
      </div>
    </main>
  )
}
