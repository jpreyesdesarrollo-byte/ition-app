import { useSesion } from '@/core/auth/contexto'
import { Boton } from '@/core/ui/boton'
import { EstadoVacio } from '@/core/ui/estados'
import { MARCA } from '@/core/theme/marca'
import { SelectorTema } from '@/core/theme/selector-tema'
import { SOCIO_DEMO } from '@/demo/socio'
import { SelectorPreferenciaFotos } from '@/features/imagenes/selector-preferencia'
import { iniciales } from '@/lib/saludo'

export default function PerfilCliente() {
  const { sesion, salir } = useSesion()
  if (!sesion) return null

  return (
    <div className="space-y-8">
      <header className="animate-aparecer flex items-center gap-4 pt-2">
        <span className="flex size-16 items-center justify-center rounded-full border border-linea-fuerte text-[18px] font-semibold leading-tight tracking-[-0.02em]">
          {iniciales(sesion.nombre)}
        </span>
        <div>
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{sesion.nombre}</h1>
          {sesion.demo && (
            <p className="mt-1.5 text-[13px] whitespace-nowrap text-tinta-suave">
              Socio N.º {SOCIO_DEMO.numero} · {MARCA.nombreCompleto}
            </p>
          )}
        </div>
      </header>
      {sesion.demo && (
        <section>
          <ul aria-label="Tu plan" className="border-t border-linea text-[15px]">
            {[
              ['Plan', SOCIO_DEMO.plan],
              ['Entrenador', SOCIO_DEMO.entrenador],
            ].map(([etiqueta, valor]) => (
              <li key={etiqueta} className="flex items-center justify-between gap-4 border-b border-linea py-3.5">
                <span className="text-tinta-suave">{etiqueta}</span>
                <span className="font-medium">{valor}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-tinta-tenue">Datos de demostración.</p>
        </section>
      )}
      <SelectorPreferenciaFotos />
      <SelectorTema />
      <EstadoVacio titulo="Tus datos" texto="La edición del perfil y las mediciones llegan en una próxima etapa." />
      {!sesion.demo && (
        <Boton variante="secundario" ancho onClick={() => void salir()}>
          Cerrar sesión
        </Boton>
      )}
    </div>
  )
}
