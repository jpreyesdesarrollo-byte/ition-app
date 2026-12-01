import { ClipboardList, LayoutTemplate, Library, Smartphone, UsersRound } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEntrenadorActual } from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'
import { recargarEn } from '@/lib/recarga'
import { iniciales } from '@/lib/saludo'

const SECCIONES = [
  { a: '/entrenador', fin: true, icono: ClipboardList, texto: 'Sesiones' },
  { a: '/entrenador/plantillas', icono: LayoutTemplate, texto: 'Plantillas' },
  { a: '/entrenador/biblioteca', icono: Library, texto: 'Biblioteca' },
  { a: '/entrenador/alumnos', icono: UsersRound, texto: 'Alumnos' },
]

/**
 * Panel del entrenador (pensado para escritorio, usable en tableta y
 * celular): barra lateral con las secciones; en pantallas chicas, las
 * secciones pasan arriba.
 */
export default function LayoutEntrenador() {
  const { sesion } = useSesion()
  const { pathname } = useLocation()
  const entrenador = useEntrenadorActual()

  return (
    <div className="min-h-dvh bg-fondo lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-b border-linea lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex h-16 items-center px-5 text-[17px] font-semibold tracking-[-0.02em] lg:h-20">Personal Trainers</div>
        <nav aria-label="Secciones del panel" className="sin-barra flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {SECCIONES.map((s) => (
            <NavLink
              key={s.a}
              to={s.a}
              end={s.fin ?? false}
              className={({ isActive }) =>
                cn(
                  'flex h-10 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-[14.5px] transition-colors',
                  isActive ? 'bg-tarjeta font-semibold text-tinta' : 'text-tinta-suave hover:bg-tarjeta hover:text-tinta',
                )
              }
            >
              <s.icono aria-hidden className="size-[18px]" strokeWidth={1.8} />
              {s.texto}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-linea p-4 lg:block">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-tinta text-[13px] font-semibold text-tinta-invertida">{iniciales(sesion?.nombre ?? '')}</span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium">{sesion?.nombre}</p>
              <p className="text-[12.5px] text-tinta-suave">Entrenador</p>
            </div>
          </div>
          {sesion?.demo && (
            // En la demostración se cambia de perfil recargando la app en la vista del alumno.
            <button type="button" onClick={() => recargarEn('/cliente')} className="mt-3 flex items-center gap-2 text-[13px] text-tinta-suave underline-offset-4 hover:underline">
              <Smartphone aria-hidden className="size-4" strokeWidth={1.8} />
              Ver la app del alumno (demo)
            </button>
          )}
        </div>
      </aside>

      <main className="min-w-0 px-5 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-[1180px]">
          {entrenador.isError ? (
            <EstadoError alReintentar={() => void entrenador.refetch()} />
          ) : entrenador.isPending ? (
            <EstadoCarga />
          ) : !entrenador.data ? (
            <EstadoVacio titulo="Sin ficha de entrenador" texto="Tu usuario todavía no está vinculado a un entrenador." />
          ) : (
            <LimiteErrores clave={pathname}>
              <Outlet />
            </LimiteErrores>
          )}
        </div>
      </main>
    </div>
  )
}
