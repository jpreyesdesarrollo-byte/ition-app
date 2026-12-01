import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/cn'

export interface ItemNavegacion {
  a: string
  etiqueta: string
  icono: LucideIcon
  /** Solo marca activo en la ruta exacta (para el inicio). */
  exacta?: boolean
  /** El ícono se rellena cuando está activo (casa, barras). */
  rellenoActivo?: boolean
  /** Ajuste del ícono (por ejemplo, girarlo). */
  claseIcono?: string
}

/** Navegación inferior: cuatro lugares, ícono y etiqueta, el activo en negro. */
export function BarraInferior({ items }: { items: ItemNavegacion[] }) {
  return (
    <nav
      aria-label="Navegación principal"
      data-ocultar-con-teclado
      className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-fondo/95 pb-[var(--relleno-nav)] backdrop-blur-md"
    >
      <ul className="mx-auto grid h-[var(--alto-nav)] max-w-[480px]" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ a, etiqueta, icono: Icono, exacta, rellenoActivo, claseIcono }) => (
          <li key={a} className="flex">
            <NavLink
              to={a}
              end={exacta ?? false}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] text-tinta-suave transition-colors duration-200',
                  isActive && 'font-semibold text-tinta',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icono
                    aria-hidden
                    className={cn('size-[22px]', claseIcono)}
                    strokeWidth={isActive ? 2 : 1.6}
                    fill={isActive && rellenoActivo ? 'currentColor' : 'none'}
                  />
                  {etiqueta}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
