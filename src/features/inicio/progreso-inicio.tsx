import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { entradasDelHistorial } from '@/domain/historial'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { recordsDelPeriodo } from '@/domain/progreso'
import type { SesionActiva } from '@/domain/sesion-activa'
import { textoTiempo } from '@/features/historial/componentes'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { textoValor } from '@/features/progreso/formato'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia, sumarDias, type FechaISO } from '@/lib/fechas'

interface Props {
  estaSemana: { hechos: number; meta: number | null }
  seguidas: number | null
  historial: readonly SesionActiva[]
  hoy: Date
  fotoDeSesion: (s: SesionActiva) => { categoria: CategoriaEntrenamiento | null; foto: string | null }
  rutas: { progreso: string; resumen: (id: string) => string }
}

const cifra = 'block min-w-0 flex-1 px-4 py-3.5 active:opacity-80'

/**
 * «Tu progreso» en Inicio (S6, 23/12/2026): esta semana sobre la meta y las semanas seguidas, en una
 * sola hoja con una línea en el medio y números grandes, y el último entrenamiento en una foto que abre su resumen. Sin dato no se inventa.
 */
export function ProgresoInicio({ estaSemana, seguidas, historial, hoy, fotoDeSesion, rutas }: Props) {
  const hoyISO = aFechaISO(hoy)
  const ultimo = entradasDelHistorial(historial)[0] ?? null
  const record = recordsDelPeriodo(historial, { desde: aFechaISO(sumarDias(hoy, -90)), hasta: hoyISO })[0] ?? null
  const meta = estaSemana.meta
  const avance = meta ? Math.min(1, estaSemana.hechos / meta) : null
  const series = ultimo ? ultimo.sesion.ejercicios.reduce((n, e) => n + e.series.filter((x) => x.estado === 'completada').length, 0) : 0
  const foto = ultimo ? fotoDeSesion(ultimo.sesion) : null

  return (
    <section aria-labelledby="titulo-tu-progreso" className="space-y-2.5">
      <h2 id="titulo-tu-progreso" className="px-1 font-display text-[22px] font-normal">
        Tu progreso
      </h2>
      <div className="flex overflow-hidden rounded-[20px] border border-linea bg-superficie">
        <Link to={rutas.progreso} className={cifra}>
          <span className="block truncate text-[clamp(11.5px,3.6vw,13px)] text-tinta-suave">Esta semana</span>
          <span className="mt-1 block font-display text-[40px] leading-[1.05] font-extralight tabular-nums">
            {estaSemana.hechos}
            {meta != null ? <span className="text-[22px] text-tinta-tenue"> / {meta}</span> : <span className="ml-1.5 font-sans text-[13px] text-tinta-suave">entrenamientos</span>}
          </span>
          {avance != null && (
            <span aria-hidden className="mt-2.5 block h-1 overflow-hidden rounded-full bg-[#E1EBED]">
              <span className="block h-full rounded-full bg-marca-elegido" style={{ width: `${Math.round(avance * 100)}%` }} />
            </span>
          )}
        </Link>
        <span aria-hidden className="my-3.5 w-px bg-linea" />
        <Link to={rutas.progreso} className={cifra}>
          <span className="block truncate text-[clamp(11.5px,3.6vw,13px)] text-tinta-suave">Semanas seguidas</span>
          <span className="mt-1 block font-display text-[40px] leading-[1.05] font-extralight tabular-nums">{seguidas ?? 0}</span>
          <span className="mt-1 block truncate text-[12.5px] text-tinta-suave">
            {record ? `Récord: ${record.nombre} ${textoValor(record.valor, record.unidad)}` : seguidas ? 'Seguí así' : 'Empieza esta semana'}
          </span>
        </Link>
      </div>
      {ultimo && foto && (
        <Link to={rutas.resumen(ultimo.sesion.id)} className="block rounded-[20px] active:opacity-85">
          <FotoDeEntrenamiento
            categoria={foto.categoria}
            fotoPropia={foto.foto}
            alt=""
            decorativa
            sizes="(max-width: 480px) 100vw, 480px"
            className="relative flex min-h-[96px] items-center overflow-hidden rounded-[20px] bg-[#0B2A35] px-4 text-white"
          >
            <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(11_42_53/0.9),rgb(11_42_53/0.35)_80%)]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] text-white/85 first-letter:uppercase">Tu último entrenamiento · {cuando(ultimo.fechaReal, hoy)}</span>
              <span className="mt-0.5 block truncate font-display text-[22px] font-light">{ultimo.sesion.rutina}</span>
              <span className="mt-0.5 block text-[12.5px] text-white/85">
                {[ultimo.duracionMs ? textoTiempo(ultimo.duracionMs) : null, series ? `${series} ${series === 1 ? 'serie' : 'series'}` : null].filter(Boolean).join(' · ')}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-white/85" />
          </FotoDeEntrenamiento>
        </Link>
      )}
    </section>
  )
}

/** «hoy», «ayer» o «el martes 8 de diciembre». */
function cuando(fecha: FechaISO, hoy: Date): string {
  if (fecha === aFechaISO(hoy)) return 'hoy'
  if (fecha === aFechaISO(sumarDias(hoy, -1))) return 'ayer'
  return `el ${nombreDia(desdeFechaISO(fecha), 'long')} ${fechaDiaMes(fecha)}`
}
