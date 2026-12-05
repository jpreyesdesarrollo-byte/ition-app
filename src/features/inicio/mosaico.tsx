import type * as React from 'react'
import { ChevronRight, QrCode } from 'lucide-react'
import { Link } from 'react-router'
import { entradasDelHistorial } from '@/domain/historial'
import { recordsDelPeriodo } from '@/domain/progreso'
import { porSemana, resumenDelMes } from '@/domain/resumen-progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { textoTiempo } from '@/features/historial/componentes'
import { textoValor } from '@/features/progreso/formato'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia, sumarDias, type FechaISO } from '@/lib/fechas'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { diaBarraMes } from './cifras'

interface Props {
  estaSemana: { hechos: number; meta: number | null }
  seguidas: number | null
  /** Hasta cuándo está paga; null si no se sabe. */
  cuota: FechaISO | null
  /** El plan del socio («Libre mensual»), si se sabe. */
  plan: string | null
  /** La foto que acompaña a una sesión (la de su día de rutina). */
  fotoDeSesion: (s: SesionActiva) => { categoria: CategoriaEntrenamiento | null; foto: string | null }
  historial: readonly SesionActiva[]
  hoy: Date
  rutas: { acceso: string; progreso: string; perfil: string; resumen: (id: string) => string }
}

const pieza = 'block rounded-[20px] border border-linea bg-superficie p-3.5 active:opacity-80'

function Titulo({ children, flecha }: { children: React.ReactNode; flecha?: boolean }) {
  return (
    <span className="flex items-center justify-between gap-2 text-[15px] font-semibold">
      {children}
      {flecha && <ChevronRight aria-hidden className="size-4 text-tinta-suave" />}
    </span>
  )
}

/**
 * Un poco de toda la app (lienzo K1): Acceso, la semana, Progreso, la cuota y
 * el último entrenamiento, cada pieza lleva a su parte. Sin dato no se
 * inventa: va «—» o la pieza dice qué falta.
 */
export function Mosaico({ estaSemana, seguidas, cuota, plan, fotoDeSesion, historial, hoy, rutas }: Props) {
  const hoyISO = aFechaISO(hoy)
  const vencida = cuota != null && cuota < hoyISO
  const semanas = porSemana(historial, hoy, 9)
  const tope = Math.max(1, estaSemana.meta ?? 0, ...semanas.map((s) => s.cantidad))
  const record = recordsDelPeriodo(historial, { desde: aFechaISO(sumarDias(hoy, -90)), hasta: hoyISO })[0] ?? null
  const mes = resumenDelMes(historial, hoy)
  const ultimo = entradasDelHistorial(historial)[0] ?? null

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Link to={rutas.acceso} className={cn(pieza, 'flex min-h-[148px] flex-col justify-between')}>
        <span className="flex items-start justify-between gap-2">
          <Titulo>Acceso</Titulo>
          <QrCode aria-hidden className="size-11 text-tinta" strokeWidth={1.5} />
        </span>
        <span data-varias-lineas className="line-clamp-2 text-[13px] leading-snug text-tinta-suave">Mostrá el QR en la entrada</span>
      </Link>

      <Link to={rutas.progreso} className={cn(pieza, 'flex min-h-[148px] flex-col justify-between')}>
        <span>
          <span className="block text-[15px] font-semibold">Esta semana</span>
          <span className="mt-1 block tabular-nums">
            <span className="font-display text-[34px] leading-none font-light">{estaSemana.hechos}</span>{' '}
            <span className="text-[14px] text-tinta-suave">
              {estaSemana.meta != null ? `de ${estaSemana.meta}` : estaSemana.hechos === 1 ? 'entreno' : 'entrenos'}
            </span>
          </span>
        </span>
        <span>
          {estaSemana.meta != null && (
            <span aria-hidden className="flex gap-1">
              {Array.from({ length: estaSemana.meta }, (_, i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < estaSemana.hechos ? 'bg-marca-elegido' : 'bg-linea')} />
              ))}
            </span>
          )}
          <span data-varias-lineas className="mt-2 line-clamp-2 text-[12.5px] leading-snug text-tinta-suave">
            {seguidas != null ? `${seguidas} ${seguidas === 1 ? 'semana seguida' : 'semanas seguidas'}` : 'Tu racha empieza esta semana'}
          </span>
        </span>
      </Link>

      <Link to={rutas.progreso} className={cn(pieza, 'col-span-2')}>
        <Titulo flecha>Progreso</Titulo>
        <span className="mt-2 flex items-end gap-4">
          <span aria-hidden className="flex h-[52px] flex-1 items-end gap-1">
            {semanas.map((s, i) => (
              <span
                key={s.lunes}
                className={cn('flex-1 rounded-[4px]', i === semanas.length - 1 ? 'bg-marca-elegido' : 'bg-[#BBD7DC]')}
                style={{ height: `${Math.max(6, (s.cantidad / tope) * 100)}%` }}
              />
            ))}
          </span>
          <span className="sr-only">Entrenamientos por semana en las últimas 9 semanas: {semanas.map((s) => s.cantidad).join(', ')}.</span>
          {record ? (
            <span className="shrink-0 text-right">
              <span className="block max-w-[150px] truncate text-[12.5px] text-tinta-suave">{record.nombre}</span>
              <span className="block font-display text-[22px] leading-tight font-light tabular-nums">{textoValor(record.valor, record.unidad)}</span>
              <span className="block text-[12px] text-marca-elegido">récord · {fechaDiaMes(record.fecha)}</span>
            </span>
          ) : (
            <span className="shrink-0 text-right">
              <span className="block font-display text-[22px] leading-tight font-light tabular-nums">{mes.entrenamientos}</span>
              <span className="block text-[12.5px] text-tinta-suave">{mes.entrenamientos === 1 ? 'entrenamiento' : 'entrenamientos'} este mes</span>
            </span>
          )}
        </span>
      </Link>

      <Link to={rutas.perfil} className={cn(pieza, 'min-h-[116px]')}>
        <span className={cn('block text-[15px] font-semibold', vencida && 'text-peligro')}>{vencida ? 'Cuota vencida' : 'Cuota'}</span>
        <span className={cn('mt-1 block font-display text-[28px] leading-none font-light tabular-nums', vencida ? 'text-peligro' : 'text-marca-elegido')}>
          {cuota == null ? '—' : diaBarraMes(cuota)}
        </span>
        <span data-varias-lineas className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-tinta-suave">{cuota == null ? 'Consultala en recepción' : [vencida ? 'venció ese día' : 'al día', plan].filter(Boolean).join(' · ')}</span>
      </Link>

      {ultimo ? (
        <Link to={rutas.resumen(ultimo.sesion.id)} className={cn(pieza, 'min-h-[116px]')}>
          <span className="block text-[15px] font-semibold">Último</span>
          <span className="mt-2 flex items-center gap-2.5">
            <FotoDeEntrenamiento
              categoria={fotoDeSesion(ultimo.sesion).categoria}
              fotoPropia={fotoDeSesion(ultimo.sesion).foto}
              alt=""
              decorativa
              sizes="40px"
              className="size-10 shrink-0 rounded-[10px]"
            />
            <span className="min-w-0">
              <span className="block truncate text-[15px]">{ultimo.sesion.rutina}</span>
              <span data-varias-lineas className="line-clamp-2 text-[12.5px] leading-snug text-tinta-suave first-letter:uppercase">
                {[nombreDia(desdeFechaISO(ultimo.fechaReal), 'long'), ultimo.duracionMs ? textoTiempo(ultimo.duracionMs) : null].filter(Boolean).join(' · ')}
              </span>
            </span>
          </span>
        </Link>
      ) : (
        <div className={cn(pieza, 'min-h-[116px]')}>
          <span className="block text-[15px] font-semibold">Último</span>
          <span className="mt-2 block text-[13px] leading-snug text-tinta-suave">Tu primer entrenamiento va a aparecer acá.</span>
        </div>
      )}
    </div>
  )
}
