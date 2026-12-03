import { Check } from 'lucide-react'
import type { DiaDeSemana, EstadoDia } from '@/domain/semana'
import { cn } from '@/lib/cn'
import { desdeFechaISO, fechaLarga, nombreDiaCorto, numeroDia, type FechaISO } from '@/lib/fechas'

const ESTADO_TEXTO: Record<EstadoDia, string> = {
  completado: 'completado',
  en_curso: 'entrenamiento en curso',
  programado: 'entrenamiento pendiente',
  no_realizado: 'sin registro',
  descanso: 'descanso',
}

interface Props {
  semana: DiaDeSemana[]
  seleccionado: FechaISO
  alSeleccionar: (fecha: FechaISO) => void
}

/**
 * Semana de lunes a domingo: nombre, número y, debajo, una marca discreta
 * del estado. El día elegido va en negro (su punto, en el color de la marca);
 * hoy, con un aro.
 */
export function PlanSemanal({ semana, seleccionado, alSeleccionar }: Props) {
  return (
    <section aria-labelledby="titulo-semana" className="border-b border-linea pb-3">
      <h2 id="titulo-semana" className="sr-only">
        Tu semana
      </h2>
      <ol className="grid grid-cols-7">
        {semana.map((d) => {
          const fecha = desdeFechaISO(d.fecha)
          const activo = d.fecha === seleccionado
          return (
            <li key={d.fecha} className="flex justify-center">
              <button
                type="button"
                onClick={() => alSeleccionar(d.fecha)}
                aria-pressed={activo}
                aria-current={d.esHoy ? 'date' : undefined}
                aria-label={`${fechaLarga(fecha)}, ${ESTADO_TEXTO[d.estado]}${d.esHoy ? ', hoy' : ''}`}
                className="flex w-full flex-col items-center gap-1.5 py-1"
              >
                <span className={cn('text-[13px] leading-none text-tinta-suave', (activo || d.esHoy) && 'text-tinta')}>
                  {nombreDiaCorto(fecha)}
                </span>
                <span
                  className={cn(
                    'flex size-10 items-center justify-center rounded-full text-[16px] tabular-nums transition-colors duration-200',
                    activo && 'bg-tinta font-semibold text-tinta-invertida',
                    !activo && d.esHoy && 'font-semibold ring-[1.5px] ring-tinta ring-inset',
                    !activo && !d.esHoy && d.estado === 'descanso' && 'text-tinta-tenue',
                    !activo && !d.esHoy && d.estado !== 'descanso' && 'font-medium',
                  )}
                >
                  {numeroDia(fecha)}
                </span>
                <Marca estado={d.estado} activo={activo} />
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Debajo del número: tilde si se completó, punto si está pendiente, aro si está en curso. */
function Marca({ estado, activo }: { estado: EstadoDia; activo: boolean }) {
  return (
    <span aria-hidden className="flex h-3.5 items-center justify-center">
      {estado === 'completado' && <Check className="size-3.5 text-hecho" strokeWidth={2.5} />}
      {estado === 'en_curso' && <span className="size-[7px] rounded-full border-[1.5px] border-tinta" />}
      {estado === 'programado' && <span className={cn('size-[5px] rounded-full', activo ? 'bg-accion' : 'bg-tinta')} />}
      {estado === 'no_realizado' && <span className="h-[1.5px] w-2 rounded-full bg-tinta-tenue" />}
    </span>
  )
}
