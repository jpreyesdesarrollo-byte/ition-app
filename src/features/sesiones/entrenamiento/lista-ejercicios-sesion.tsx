import { Check } from 'lucide-react'
import { Hoja } from '@/core/ui/hoja'
import type { EjercicioSesion } from '@/domain/sesion-activa'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { cn } from '@/lib/cn'

interface Props {
  ejercicios: EjercicioSesion[]
  actual: number
  alElegir: (indice: number) => void
  alCerrar: () => void
}

/** Los ejercicios de la sesión con su avance; tocar uno lo abre. */
export function HojaEjercicios({ ejercicios, actual, alElegir, alCerrar }: Props) {
  return (
    <Hoja idTitulo="titulo-ejercicios" titulo="Ejercicios" alCerrar={alCerrar}>
      <ol className="mt-3 space-y-1.5">
        {ejercicios.map((e, i) => {
          const hechas = e.series.filter((s) => s.estado === 'completada').length
          const completo = hechas === e.series.length
          return (
            <li key={e.ejercicioAsignadoId}>
              <button
                type="button"
                aria-current={i === actual ? 'step' : undefined}
                onClick={() => alElegir(i)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[14px] border p-2 text-left',
                  i === actual ? 'border-activo-borde bg-activo-suave' : 'border-transparent bg-tarjeta',
                )}
              >
                <MiniaturaEjercicio claveFoto={e.claveFoto} nombre={e.nombre} className="h-[46px] w-[72px] shrink-0 rounded-[10px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{e.nombre}</span>
                  <span className="block text-[13px] text-tinta-suave">
                    {hechas} de {e.series.length} series
                    {i === actual && ' · Actual'}
                  </span>
                </span>
                {completo ? (
                  <span aria-label="Completo" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-activo text-activo-texto">
                    <Check aria-hidden className="size-3.5" strokeWidth={3} />
                  </span>
                ) : (
                  <span aria-hidden className="size-6 shrink-0 rounded-full border-[1.5px] border-linea-fuerte" />
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </Hoja>
  )
}
