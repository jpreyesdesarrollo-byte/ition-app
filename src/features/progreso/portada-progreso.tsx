import { Check } from 'lucide-react'
import { Link } from 'react-router'
import type { AsignacionRutina, CategoriaEntrenamiento } from '@/domain/modelos'
import { duracionMs, rachaSemanas } from '@/domain/progreso'
import { porSemana, resumenDelMes, semanaDeLaRutina } from '@/domain/resumen-progreso'
import { metaSemanal } from '@/domain/seguimiento'
import type { SesionActiva } from '@/domain/sesion-activa'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { rutinaPrincipal } from '@/features/inicio/hero'
import { ETIQUETA_SENSACION } from '@/features/sesiones/resumen/componentes'
import { cn } from '@/lib/cn'
import { aFechaISO, cuandoEs, desdeFechaISO, nombreDiaCorto } from '@/lib/fechas'
import { useBarraDeEstado } from '@/lib/use-nativo'

interface Props {
  historial: readonly SesionActiva[]
  asignaciones: readonly AsignacionRutina[]
  hoy: Date
  rutaResumen: (id: string) => string
}

/**
 * Progreso (lienzo P3): la foto con el velo de la marca y el mes en tres
 * cifras; debajo, en la hoja blanca, la semana, las semanas y lo último.
 * Solo se muestra con historial: sin datos no hay portada con ceros.
 */
export function PortadaProgreso({ historial, asignaciones, hoy, rutaResumen }: Props) {
  // En el iPhone: la hora y la batería en blanco sobre la foto (o el azul) de arriba.
  useBarraDeEstado('clara')
  const hoyISO = aFechaISO(hoy)
  const mes = resumenDelMes(historial, hoy)
  const racha = rachaSemanas(
    asignaciones.filter((a) => a.origen !== 'suelto'),
    [...historial],
    hoy,
  )
  const rutina = rutinaPrincipal(asignaciones, hoyISO)
  const meta = rutina ? metaSemanal(rutina) : null
  const semana = semanaDeLaRutina(historial, hoy)
  const hechos = semana.filter((d) => d.marca === 'rutina').length
  const semanas = porSemana(historial, hoy)
  const tope = Math.max(meta ?? 0, ...semanas.map((s) => s.cantidad), 1)
  const ultimos = historial
    .filter((s) => s.estado === 'completada')
    .sort((a, b) => (b.finalizadaEn ?? b.fecha).localeCompare(a.finalizadaEn ?? a.fecha))
    .slice(0, 3)
  // Solo se celebra lo que es cierto; si no, un título neutro (las cifras dicen el resto).
  const titulo = mes.mejorMes ? 'Tu mejor mes hasta ahora' : 'Así va tu mes'

  const categoriaDe = (s: SesionActiva): CategoriaEntrenamiento =>
    asignaciones.find((a) => a.id === s.asignacionId)?.plantilla.dias.find((d) => d.id === s.diaId)?.categoria ?? 'fuerza-cuerpo-completo'

  return (
    <>
      <section aria-labelledby="titulo-progreso">
        <FotoDeEntrenamiento categoria="fuerza-cuerpo-completo" fotoPropia={null} alt="" decorativa sizes="(min-width: 480px) 480px, 100vw" prioridad className="-mx-4 -mt-4 text-white [background-color:#07566D]">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(7_86_109/0.72)_0%,rgb(7_86_109/0.45)_45%,rgb(8_28_34/0.92)_100%)]"
          />
          <div className="px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-12">
            <h1 id="titulo-progreso" className="font-display text-[32px] leading-none font-normal">
              Progreso
            </h1>
            <p className="mt-12 text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{mes.mes}</p>
            <p className="mt-1.5 font-display text-[36px] leading-[1.05] font-light [text-wrap:balance]">{titulo}</p>
            <dl className="mt-5 grid grid-cols-3 gap-2">
              {[
                [String(mes.entrenamientos), 'Entrenamientos'],
                [String(mes.minutos), 'Minutos'],
                [racha > 0 ? String(racha) : '—', 'Semanas seguidas'],
              ].map(([v, t]) => (
                <div key={t} className="flex flex-col-reverse rounded-[16px] border border-white/30 bg-white/12 px-3 py-2.5 backdrop-blur-md">
                  <dt className="mt-1 text-[11px] leading-tight text-white/80">{t}</dt>
                  <dd className="font-display text-[26px] leading-none font-light tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </FotoDeEntrenamiento>
      </section>

      <div className="relative -mx-4 -mt-11 rounded-t-[28px] bg-tarjeta px-4 pt-5 pb-2">
        <div className="flex items-center justify-between text-[14px]">
          <h2 className="font-medium">Esta semana</h2>
          {meta != null && (
            <p className={cn('font-medium', hechos >= meta ? 'text-marca-elegido' : 'text-tinta-suave')}>
              {hechos} de {meta}
              {hechos >= meta ? ' · meta cumplida' : ''}
            </p>
          )}
        </div>
        <ol aria-label="Esta semana" className="mt-2 grid grid-cols-7">
          {semana.map((d) => {
            const fecha = desdeFechaISO(d.fecha)
            return (
              <li key={d.fecha} className="flex flex-col items-center gap-1.5" aria-current={d.hoy ? 'date' : undefined}>
                <span aria-hidden className="text-[12px] text-tinta-suave">
                  {nombreDiaCorto(fecha).charAt(0)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full',
                    d.marca === 'rutina' && 'bg-marca-elegido text-white',
                    d.marca === 'otra' && 'border-[1.5px] border-marca-elegido',
                    d.hoy && d.marca === null && 'border-[1.5px] border-tinta',
                  )}
                >
                  {d.marca === 'rutina' && <Check className="size-4" strokeWidth={2.5} />}
                </span>
                <span className="sr-only">
                  {fecha.toLocaleDateString('es-UY', { weekday: 'long' })}
                  {d.hoy ? ', hoy' : ''}
                  {d.marca === 'rutina' ? ', entrenaste tu rutina' : d.marca === 'otra' ? ', hiciste otra cosa' : ''}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="mt-6 flex items-center justify-between text-[14px]">
          <h2 className="font-medium">Por semana</h2>
          {meta != null && <p className="text-tinta-tenue">Meta: {meta}</p>}
        </div>
        <div className="relative mt-3 h-[124px]">
          {meta != null && (
            <div aria-hidden className="absolute inset-x-0 border-t border-dashed border-linea-fuerte" style={{ bottom: `${20 + (meta / tope) * 96}px` }} />
          )}
          <ol aria-label="Entrenamientos por semana" className="absolute inset-0 flex items-end gap-2">
            {semanas.map((s, i) => {
              const ultima = i === semanas.length - 1
              return (
                <li key={s.lunes} className="flex flex-1 flex-col items-center gap-1.5">
                  <span
                    aria-hidden
                    className={cn('w-full rounded-[8px]', ultima ? 'bg-marca-elegido' : 'bg-[#BFD9DD]')}
                    style={{ height: `${Math.max(4, (s.cantidad / tope) * 96)}px` }}
                  />
                  <span aria-hidden className="text-[10px] text-tinta-tenue">
                    {s.etiqueta}
                  </span>
                  <span className="sr-only">
                    {ultima ? 'Esta semana' : `Semana del ${s.etiqueta}`}: {s.cantidad}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>

        <h2 className="mt-6 text-[14px] font-medium">Últimos</h2>
        <ul aria-label="Últimos entrenamientos" className="mt-1">
          {ultimos.map((s) => {
            const ms = duracionMs(s)
            const datos = [cuandoEs(s.fecha, hoyISO), s.sensacion ? `esfuerzo ${ETIQUETA_SENSACION[s.sensacion].toLowerCase()}` : null].filter(Boolean).join(' · ')
            return (
              <li key={s.id} className="border-t border-linea first:border-t-0">
                <Link to={rutaResumen(s.id)} className="flex min-h-[64px] items-center gap-3 py-2 active:opacity-70">
                  <FotoDeEntrenamiento
                    categoria={categoriaDe(s)}
                    fotoPropia={null}
                    alt=""
                    decorativa
                    sizes="48px"
                    className="size-12 shrink-0 rounded-[12px]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{s.rutina}</span>
                    <span className="block truncate text-[13px] text-tinta-suave first-letter:uppercase">{datos}</span>
                  </span>
                  {ms !== null && <span className="shrink-0 text-[13px] text-tinta-suave tabular-nums">{Math.max(1, Math.round(ms / 60000))} min</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
