import { useSesion } from '@/core/auth/contexto'
import { Boton } from '@/core/ui/boton'
import { EstadoVacio } from '@/core/ui/estados'
import { SelectorTema } from '@/core/theme/selector-tema'
import { SelectorPreferenciaFotos } from '@/features/imagenes/selector-preferencia'
import { recargarEn } from '@/lib/recarga'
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
          {sesion.demo && <p className="mt-1.5 text-[13px] text-tinta-suave">Perfil de demostración</p>}
        </div>
      </header>
      <SelectorPreferenciaFotos />
      <SelectorTema />
      <EstadoVacio titulo="Tus datos" texto="La edición del perfil y las mediciones llegan en una próxima etapa." />
      {sesion.demo && (
        // Demostración: se recarga la app en el panel del entrenador (otro perfil de ejemplo).
        <button type="button" onClick={() => recargarEn('/entrenador')} className="block text-[14px] text-tinta-suave underline underline-offset-4">
          Ver el panel del entrenador (demo)
        </button>
      )}
      {!sesion.demo && (
        <Boton variante="secundario" ancho onClick={() => void salir()}>
          Cerrar sesión
        </Boton>
      )}
    </div>
  )
}
