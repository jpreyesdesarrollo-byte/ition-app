import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { duracionPlan } from '@/domain/hibrido/plan'
import type { MovimientoBiblioteca } from '@/domain/hibrido/modelos'
import { sesionDisponible } from '@/domain/sesion-activa'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaCorta, nombreDia, sumarDias, type FechaISO } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'
import { IconoBloque } from './iconos'
import { useBiblioteca, useSesionesHibridasDelCliente, type SesionHibridaDelAlumno } from './usar-hibrido'

function estadoDe(s: SesionHibridaDelAlumno, hoy: FechaISO): { texto: string; tono: 'hecho' | 'activo' | 'normal' | 'tenue' } {
  if (s.ejecucion?.estado === 'completada') return { texto: 'Completada', tono: 'hecho' }
  if (s.ejecucion?.estado === 'en_curso') return { texto: 'En curso', tono: 'activo' }
  if (!sesionDisponible(s.asignacion.fecha, hoy)) return { texto: 'Próxima', tono: 'tenue' }
  return { texto: s.asignacion.fecha === hoy ? 'Hoy' : 'Pendiente', tono: 'normal' }
}

/** Sesiones por bloques del alumno: una fila por sesión, con su estado. */
export function ListaSesionesHibridas({
  sesiones,
  hoy,
  movimientos,
  alAbrir,
  className,
}: {
  sesiones: SesionHibridaDelAlumno[]
  hoy: FechaISO
  movimientos: readonly MovimientoBiblioteca[]
  alAbrir: (s: SesionHibridaDelAlumno) => void
  className?: string
}) {
  if (sesiones.length === 0) return null
  return (
    <ul className={cn('divide-y divide-linea border-y border-linea', className)}>
      {sesiones.map((s) => {
        const estado = estadoDe(s, hoy)
        const d = duracionPlan(s.plan, movimientos)
        const fecha = desdeFechaISO(s.asignacion.fecha)
        const principal = s.plan.bloques.find((b) => b.destacado) ?? s.plan.bloques[0]
        return (
          <li key={s.asignacion.id}>
            <button type="button" onClick={() => alAbrir(s)} className="flex w-full items-center gap-3 py-3 text-left">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-tarjeta">
                {principal && <IconoBloque tipo={principal.tipo} className="size-[21px]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] leading-tight font-semibold">{s.plan.titulo}</span>
                <span className="mt-0.5 block truncate text-[13px] text-tinta-suave">
                  {conMayuscula(nombreDia(fecha, 'short'))} {fechaCorta(s.asignacion.fecha)} · {s.plan.bloques.length} bloques
                  {d.minutos > 0 && ` · ${d.estimada ? '≈ ' : ''}${d.minutos} min`}
                </span>
              </span>
              <span
                className={cn(
                  'shrink-0 text-[12.5px] font-medium',
                  estado.tono === 'hecho' && 'text-hecho',
                  estado.tono === 'activo' && 'text-activo',
                  estado.tono === 'tenue' && 'text-tinta-tenue',
                )}
              >
                {estado.texto}
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-tenue" strokeWidth={2} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Sección del alumno con sus sesiones por bloques. Con `fecha`, solo las de
 * ese día (Inicio); sin fecha, las en curso, de hoy y próximas (14 días) y
 * las terminadas en las últimas dos semanas (Entrenamientos).
 */
export function SeccionSesionesHibridas({
  clienteId,
  hoy,
  fecha,
  alAbrir,
  titulo = 'Entrenamientos híbridos',
}: {
  clienteId: string | undefined
  hoy: FechaISO
  fecha?: FechaISO
  alAbrir: (s: SesionHibridaDelAlumno) => void
  titulo?: string
}) {
  const sesiones = useSesionesHibridasDelCliente(clienteId)
  const biblioteca = useBiblioteca()
  const idTitulo = React.useId()
  if (!sesiones.data || !biblioteca.data) return null
  const desde = aFechaISO(sumarDias(desdeFechaISO(hoy), -14))
  const hasta = aFechaISO(sumarDias(desdeFechaISO(hoy), 14))
  const visibles = sesiones.data.filter((s) =>
    fecha
      ? s.asignacion.fecha === fecha
      : s.ejecucion?.estado === 'en_curso' || (s.asignacion.fecha >= desde && s.asignacion.fecha <= hasta && (s.asignacion.fecha >= hoy || s.ejecucion?.estado === 'completada')),
  )
  if (visibles.length === 0) return null
  // Primero lo que está en curso o toca hoy, después lo que viene y al final lo ya hecho (lo más reciente arriba).
  const peso = (x: SesionHibridaDelAlumno) => (x.ejecucion?.estado === 'completada' ? 2 : x.ejecucion?.estado === 'en_curso' || x.asignacion.fecha <= hoy ? 0 : 1)
  visibles.sort((a, b) => peso(a) - peso(b) || (peso(a) === 2 ? b.asignacion.fecha.localeCompare(a.asignacion.fecha) : a.asignacion.fecha.localeCompare(b.asignacion.fecha)))
  return (
    <section aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className="text-[19px] font-semibold tracking-[-0.02em]">
        {titulo}
      </h2>
      <ListaSesionesHibridas sesiones={visibles} hoy={hoy} movimientos={biblioteca.data} alAbrir={alAbrir} className="mt-2" />
    </section>
  )
}
