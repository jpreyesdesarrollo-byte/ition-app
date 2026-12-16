import { Link } from 'react-router'
import { cn } from '@/lib/cn'
import type { FechaISO } from '@/lib/fechas'
import { estadoCuota } from './cuota'

/**
 * Arriba de Inicio (lienzo F2): «Hola, …» chico, el mes como título y, a la derecha, la cuota en una
 * pastilla con un aro que muestra cuánto le queda (en rojo y con texto si venció). Lleva al Perfil.
 */
export function EncabezadoInicio({ nombre, mes, cuota, hoy }: { nombre: string; mes: string; cuota: FechaISO | null; hoy: Date }) {
  const estado = cuota ? estadoCuota(cuota, hoy) : null
  return (
    <header className="flex items-end justify-between gap-3 px-1 pt-[calc(env(safe-area-inset-top)+8px)]">
      <div className="min-w-0">
        <p className="truncate text-[14px] text-tinta-suave">Hola, {nombre}</p>
        <h1 className="font-display text-[32px] leading-[1.1] font-light tracking-[-0.01em] first-letter:uppercase">{mes}</h1>
      </div>
      {estado && (
        <Link
          to="/cliente/perfil"
          aria-label={estado.texto}
          className={cn(
            'mb-1 flex h-9 shrink-0 items-center gap-2 rounded-full border bg-superficie pr-3.5 pl-1.5 text-[13px] font-medium whitespace-nowrap active:opacity-80',
            estado.vencida ? 'border-peligro/50 text-peligro' : 'border-linea text-tinta',
          )}
        >
          <Aro lleno={estado.lleno} vencida={estado.vencida} />
          <span aria-hidden>{estado.vencida ? 'Cuota vencida' : estado.dias === 0 ? 'Vence hoy' : `Al día · ${estado.dias} ${estado.dias === 1 ? 'día' : 'días'}`}</span>
        </Link>
      )}
    </header>
  )
}

function Aro({ lleno, vencida }: { lleno: number; vencida: boolean }) {
  const r = 9
  const largo = 2 * Math.PI * r
  return (
    <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90">
      <circle cx="12" cy="12" r={r} fill="none" strokeWidth="3" className={vencida ? 'stroke-peligro/25' : 'stroke-[#DCEBEE]'} />
      {vencida ? (
        <circle cx="12" cy="12" r="4" className="fill-peligro" />
      ) : (
        <circle cx="12" cy="12" r={r} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-marca-elegido" strokeDasharray={`${largo * lleno} ${largo}`} />
      )}
    </svg>
  )
}
