import { ChevronRight, Dumbbell, PersonStanding } from 'lucide-react'
import { categoriaDePortada } from '@/domain/entrenamiento'
import type { AsignacionRutina } from '@/domain/modelos'
import { seguimientoDe } from '@/domain/seguimiento'

interface Props {
  asignaciones: AsignacionRutina[]
  alAbrir: (asignacion: AsignacionRutina) => void
}

/** Dato del programa (no de una sesión suelta): cuántos días por semana se entrena. */
function resumen(a: AsignacionRutina): string {
  if (seguimientoDe(a) === 'orden') {
    const n = a.plantilla.dias.length
    return `${n} ${n === 1 ? 'día' : 'días'} · en orden`
  }
  const dias = new Set(a.calendario.map((c) => c.diaSemana)).size
  return dias === 1 ? '1 día por semana' : `${dias} días por semana`
}

/** «Mi programa»: una fila por rutina, con su ícono, frecuencia y chevron. */
export function MiPrograma({ asignaciones, alAbrir }: Props) {
  return (
    <section aria-labelledby="titulo-programa">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-programa" className="text-[24px] font-semibold tracking-[-0.02em]">
          Mi programa
        </h2>
        <span className="shrink-0 text-[15px] whitespace-nowrap text-tinta-suave">
          {asignaciones.length} {asignaciones.length === 1 ? 'rutina' : 'rutinas'}
        </span>
      </div>
      <ul className="mt-2 divide-y divide-linea">
        {asignaciones.map((a) => {
          const movilidad = categoriaDePortada(a) === 'movilidad'
          const Icono = movilidad ? PersonStanding : Dumbbell
          return (
            <li key={a.id}>
              <button type="button" onClick={() => alAbrir(a)} className="flex w-full items-center gap-4 py-3 text-left active:opacity-70">
                <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-superficie-hundida">
                  {/* La pesa de lucide viene en diagonal: girada queda horizontal, como en la barra inferior. */}
                  <Icono className={movilidad ? 'size-6' : 'size-6 rotate-45'} strokeWidth={1.5} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[18px] leading-tight font-semibold tracking-[-0.01em]">{a.plantilla.nombre}</span>
                  <span className="mt-0.5 block truncate text-[15px] text-tinta-suave">{resumen(a)}</span>
                </span>
                <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
