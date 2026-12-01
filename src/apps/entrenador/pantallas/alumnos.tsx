import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { useAsignacionesDelEntrenador, useClientesDelEntrenador, useEntrenadorActual } from '@/features/hibrido/usar-hibrido'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'
import { iniciales } from '@/lib/saludo'

/** Alumnos del entrenador, con su próxima sesión por bloques. */
export default function Alumnos() {
  const entrenador = useEntrenadorActual()
  const clientes = useClientesDelEntrenador(entrenador.data)
  const asignaciones = useAsignacionesDelEntrenador(entrenador.data)
  const hoy = aFechaISO(new Date())

  if (clientes.isError || asignaciones.isError) return <EstadoError alReintentar={() => void clientes.refetch()} />
  if (clientes.isPending || asignaciones.isPending) return <EstadoCarga />

  return (
    <div>
      <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">Alumnos</h1>
      <p className="mt-1 text-[15px] text-tinta-suave">Objetivos, sesiones asignadas y seguimiento de cada uno.</p>
      {clientes.data.length === 0 ? (
        <EstadoVacio className="mt-8" titulo="Todavía no tenés alumnos" texto="Cuando sumes alumnos, los vas a ver acá." />
      ) : (
        <ul className="mt-7 divide-y divide-linea border-y border-linea">
          {clientes.data.map((c) => {
            const proxima = asignaciones.data.find((a) => a.clienteId === c.id && a.estado === 'programada' && a.fecha >= hoy)
            return (
              <li key={c.id}>
                <Link to={`/entrenador/alumnos/${c.id}`} className="flex items-center gap-4 py-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tinta text-[14px] font-semibold text-tinta-invertida">{iniciales(c.nombre)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold">{c.nombre}</span>
                    {c.objetivo && <span className="block truncate text-[13.5px] text-tinta-suave">{c.objetivo}</span>}
                  </span>
                  <span className="hidden shrink-0 text-right text-[13px] text-tinta-suave sm:block">
                    {proxima ? (
                      <>
                        Próxima sesión
                        <span className="block font-medium text-tinta">
                          {proxima.fecha === hoy ? 'Hoy' : `${conMayuscula(nombreDia(desdeFechaISO(proxima.fecha), 'short'))} ${fechaDiaMes(proxima.fecha)}`}
                        </span>
                      </>
                    ) : (
                      'Sin sesiones próximas'
                    )}
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-tenue" strokeWidth={2} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
