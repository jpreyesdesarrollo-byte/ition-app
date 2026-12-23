import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/cn'

export interface ItemNavegacion {
  a: string
  etiqueta: string
  icono: LucideIcon
  /** Solo marca activo en la ruta exacta (para el inicio). */
  exacta?: boolean
  /** Del diseño anterior: la barra flotante no rellena íconos. */
  rellenoActivo?: boolean
  /** Ajuste del ícono (por ejemplo, girarlo). */
  claseIcono?: string
}

/** Navegación inferior (piel nueva): flotante, del color de la marca; el activo con un fondo claro y en blanco. */
export function BarraInferior({ items }: { items: ItemNavegacion[] }) {
  return (
    <nav
      aria-label="Navegación principal"
      data-ocultar-con-teclado
      className="fixed inset-x-[14px] bottom-[calc(14px+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-[452px] rounded-[22px] bg-marca p-1.5 shadow-[0_10px_30px_-8px_rgba(7,86,109,0.55)]"
    >
      <ul className="grid h-[calc(var(--alto-nav)-0.75rem)] gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ a, etiqueta, icono: Icono, exacta, claseIcono }) => (
          <li key={a} className="flex">
            <NavLink
              to={a}
              end={exacta ?? false}
              data-tacto="seleccion"
              className={({ isActive }) =>
                cn(
                  'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium whitespace-nowrap text-white/70 transition-colors duration-200',
                  isActive && 'bg-white/16 text-white',
                )
              }
            >
              <Icono aria-hidden className={cn('size-5', claseIcono)} strokeWidth={1.75} />
              {etiqueta}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
