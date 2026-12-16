import type { SesionActiva } from '@/domain/sesion-activa'
import { cn } from '@/lib/cn'
import { aFechaISO, nombreDia, nombreDiaCorto, numeroDia, sumarDias, type FechaISO } from '@/lib/fechas'

/**
 * La semana en pastillas (F2, como en nutrición): lunes a domingo con su número; hoy en el azul de la
 * marca; un punto turquesa si entrenó su rutina, un aro si hizo otra cosa. Lo pasado está en Progreso.
 */
export function SemanaPastillas({ lunes, hoyISO, sesiones }: { lunes: Date; hoyISO: FechaISO; sesiones: readonly SesionActiva[] }) {
  const dias = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i)
    const iso = aFechaISO(fecha)
    const del = sesiones.filter((x) => x.fecha === iso && x.estado === 'completada')
    const marca: 'rutina' | 'otra' | null = del.some((x) => !x.asignacionId.startsWith('suelto:')) ? 'rutina' : del.length ? 'otra' : null
    return { fecha, iso, marca }
  })
  return (
    <ol aria-label="Esta semana" className="flex gap-[5px]">
      {dias.map((d) => {
        const hoy = d.iso === hoyISO
        const texto = d.marca === 'rutina' ? 'entrenaste tu rutina' : d.marca === 'otra' ? 'hiciste otra cosa' : null
        return (
          <li
            key={d.iso}
            aria-current={hoy ? 'date' : undefined}
            className={cn(
              'flex h-[62px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[16px]',
              hoy ? 'bg-marca text-white' : 'bg-superficie text-tinta',
            )}
          >
            <span aria-hidden className={cn('text-[11px]', hoy ? 'text-white/85' : 'text-tinta-suave')}>
              {nombreDiaCorto(d.fecha).charAt(0).toUpperCase()}
            </span>
            <span aria-hidden className="font-display text-[19px] leading-none tabular-nums">
              {numeroDia(d.fecha)}
            </span>
            <span
              aria-hidden
              className={cn(
                'size-[6px] rounded-full',
                d.marca === 'rutina' ? (hoy ? 'bg-white' : 'bg-marca-elegido') : d.marca === 'otra' ? (hoy ? 'border border-white' : 'border border-marca-elegido') : '',
              )}
            />
            <span className="sr-only">
              {nombreDia(d.fecha, 'long')}
              {hoy ? ', hoy' : ''}
              {texto ? `, ${texto}` : ''}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
