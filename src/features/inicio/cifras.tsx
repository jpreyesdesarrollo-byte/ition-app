import { Check } from 'lucide-react'
import type { SesionActiva } from '@/domain/sesion-activa'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia, nombreDiaCorto, numeroDia, sumarDias, type FechaISO } from '@/lib/fechas'

/** «19/12». */
export function diaBarraMes(fecha: FechaISO): string {
  const [, m, d] = fecha.split('-')
  return `${d}/${m}`
}

/**
 * Tres cifras en una hoja: la semana, cuántas semanas seguidas y la cuota.
 * Sin dato no se inventa un número: va «—».
 */
export function Cifras({
  estaSemana,
  seguidas,
  cuota,
  hoyISO,
}: {
  estaSemana: { hechos: number; meta: number | null }
  seguidas: number | null
  /** Hasta cuándo está paga; null si no se sabe. */
  cuota: FechaISO | null
  hoyISO: FechaISO
}) {
  const vencida = cuota != null && cuota < hoyISO
  return (
    <dl className="grid grid-cols-3 divide-x divide-linea rounded-[16px] border border-linea bg-tarjeta">
      <div className="min-w-0 px-3.5 py-3">
        <dt className="truncate text-[13px] text-tinta-suave">Esta semana</dt>
        <dd className="mt-0.5 truncate tabular-nums">
          <span className="font-display text-[28px] leading-none">{estaSemana.hechos}</span>{' '}
          <span className="text-[13px] text-tinta-suave">
            {estaSemana.meta != null ? `de ${estaSemana.meta}` : estaSemana.hechos === 1 ? 'entreno' : 'entrenos'}
          </span>
        </dd>
      </div>
      <div className="min-w-0 px-3.5 py-3">
        <dt className="truncate text-[13px] text-tinta-suave">Seguidas</dt>
        <dd className="mt-0.5 truncate tabular-nums">
          <span className="font-display text-[28px] leading-none">{seguidas ?? '—'}</span>{' '}
          {seguidas != null && <span className="text-[13px] text-tinta-suave">{seguidas === 1 ? 'semana' : 'semanas'}</span>}
        </dd>
      </div>
      <div className="min-w-0 px-3.5 py-3">
        <dt className={cn('truncate text-[13px]', vencida ? 'text-peligro' : 'text-tinta-suave')}>
          {cuota == null ? 'Cuota' : vencida ? 'Cuota vencida' : 'Cuota al día'}
        </dt>
        <dd className={cn('mt-0.5 font-display text-[28px] leading-none tabular-nums', vencida ? 'text-peligro' : 'text-marca-elegido')}>
          {cuota == null ? '—' : diaBarraMes(cuota)}
        </dd>
      </div>
    </dl>
  )
}

/** Cuota vencida: una línea en rojo, con texto (no solo el color), que dice cómo pagarla. */
export function AvisoCuota({ vence }: { vence: FechaISO }) {
  return (
    <p role="status" className="border-y border-peligro/40 py-3 text-[15px] text-peligro">
      Tu cuota venció el {nombreDia(desdeFechaISO(vence), 'long')} {fechaDiaMes(vence)}. Pagala en recepción o por transferencia.
    </p>
  )
}

/**
 * La semana de lunes a domingo, sin tocar: tilde si entrenó su rutina, punto
 * hueco si hizo otra cosa, hoy en negro. Lo que no hizo no se marca.
 */
export function SemanaCorta({ lunes, hoyISO, sesiones }: { lunes: Date; hoyISO: FechaISO; sesiones: readonly SesionActiva[] }) {
  const dias = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i)
    const iso = aFechaISO(fecha)
    const del = sesiones.filter((s) => s.fecha === iso && s.estado === 'completada')
    const marca: 'rutina' | 'otra' | null = del.some((s) => !s.asignacionId.startsWith('suelto:')) ? 'rutina' : del.length ? 'otra' : null
    return { fecha, iso, marca }
  })
  return (
    <ol aria-label="Tu semana" className="grid grid-cols-7 rounded-[16px] border border-linea bg-tarjeta px-1 py-3">
      {dias.map((d) => {
        const hoy = d.iso === hoyISO
        const texto = d.marca === 'rutina' ? 'entrenaste tu rutina' : d.marca === 'otra' ? 'hiciste otra cosa' : null
        return (
          <li key={d.iso} className="flex flex-col items-center gap-1.5" aria-current={hoy ? 'date' : undefined}>
            <span aria-hidden className="text-[12px] text-tinta-suave">
              {nombreDiaCorto(d.fecha).charAt(0)}
            </span>
            <span
              aria-hidden
              className={cn(
                'flex size-9 items-center justify-center rounded-full text-[16px] tabular-nums',
                hoy && 'bg-tinta font-semibold text-tinta-invertida',
              )}
            >
              {numeroDia(d.fecha)}
            </span>
            <span aria-hidden className="flex h-3.5 items-center">
              {d.marca === 'rutina' && <Check className="size-3.5 text-marca-elegido" strokeWidth={2.5} />}
              {d.marca === 'otra' && <span className="size-2 rounded-full border-[1.5px] border-marca-elegido" />}
            </span>
            <span className="sr-only">
              {nombreDia(d.fecha, 'long')} {numeroDia(d.fecha)}
              {hoy ? ', hoy' : ''}
              {texto ? `, ${texto}` : ''}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
