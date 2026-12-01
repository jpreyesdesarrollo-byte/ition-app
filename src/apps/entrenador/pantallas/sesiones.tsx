import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { duracionPlan, ETIQUETA_MODALIDAD, validarPlan } from '@/domain/hibrido/plan'
import { IconoBloque } from '@/features/hibrido/iconos'
import {
  useAsignacionesDelEntrenador,
  useBiblioteca,
  useClientesDelEntrenador,
  useEntrenadorActual,
  usePlanes,
} from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia, sumarDias } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'

/** Sesiones planificadas del entrenador y lo asignado para los próximos días. */
export default function SesionesEntrenador() {
  const navegar = useNavigate()
  const entrenador = useEntrenadorActual()
  const planes = usePlanes(entrenador.data)
  const asignaciones = useAsignacionesDelEntrenador(entrenador.data)
  const clientes = useClientesDelEntrenador(entrenador.data)
  const biblioteca = useBiblioteca()
  const hoy = aFechaISO(new Date())

  const error = planes.isError || asignaciones.isError || clientes.isError || biblioteca.isError
  const cargando = planes.isPending || asignaciones.isPending || clientes.isPending || biblioteca.isPending
  const sesiones = (planes.data ?? []).filter((p) => !p.esPlantilla)
  const limite = aFechaISO(sumarDias(new Date(), 14))
  const proximas = (asignaciones.data ?? []).filter((a) => a.estado === 'programada' && a.fecha >= hoy && a.fecha <= limite)
  const nombre = (id: string) => clientes.data?.find((c) => c.id === id)?.nombre ?? 'Alumno'
  const titulo = (id: string) => planes.data?.find((p) => p.id === id)?.titulo || 'Sesión'

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">Sesiones</h1>
          <p className="mt-1 text-[15px] text-tinta-suave">Planificá entrenamientos tradicionales, híbridos o combinados y asignalos a tus alumnos.</p>
        </div>
        <Boton onClick={() => navegar('/entrenador/sesiones/nueva')}>
          <Plus aria-hidden />
          Nueva sesión
        </Boton>
      </header>

      {error ? (
        <div className="mt-10">
          <EstadoError alReintentar={() => void planes.refetch()} />
        </div>
      ) : cargando ? (
        <div className="mt-10">
          <EstadoCarga />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-labelledby="titulo-planificadas">
            <h2 id="titulo-planificadas" className="text-[17px] font-semibold">
              Planificadas
            </h2>
            {sesiones.length === 0 ? (
              <EstadoVacio className="mt-4" titulo="Todavía no hay sesiones" texto="Creá la primera con «Nueva sesión» o desde una plantilla." />
            ) : (
              <div className="mt-3 overflow-x-auto rounded-[16px] border border-linea">
                <table className="w-full min-w-[640px] text-left text-[14px]">
                  <thead className="border-b border-linea text-[12.5px] text-tinta-suave">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Sesión</th>
                      <th className="px-3 py-2.5 font-medium">Modalidad</th>
                      <th className="px-3 py-2.5 font-medium">Bloques</th>
                      <th className="px-3 py-2.5 font-medium">Duración</th>
                      <th className="px-3 py-2.5 font-medium">Estado</th>
                      <th className="px-4 py-2.5 font-medium">Asignada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-linea">
                    {sesiones.map((p) => {
                      const d = duracionPlan(p, biblioteca.data)
                      const lista = p.estado === 'lista' && validarPlan(p).length === 0
                      const veces = (asignaciones.data ?? []).filter((a) => a.planId === p.id && a.estado === 'programada').length
                      const principal = p.bloques.find((b) => b.destacado) ?? p.bloques[0]
                      return (
                        <tr key={p.id} className="hover:bg-tarjeta/60">
                          <td className="px-4 py-3">
                            <Link to={`/entrenador/sesiones/${p.id}`} className="flex items-center gap-3 font-semibold">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-tarjeta">
                                {principal && <IconoBloque tipo={principal.tipo} className="size-[17px]" />}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate">{p.titulo.trim() || 'Sesión sin título'}</span>
                                {p.subtitulo && <span className="block truncate text-[12.5px] font-normal text-tinta-suave">{p.subtitulo}</span>}
                              </span>
                            </Link>
                          </td>
                          <td className="px-3 py-3 text-tinta-suave">{ETIQUETA_MODALIDAD[p.modalidad]}</td>
                          <td className="px-3 py-3 tabular-nums">{p.bloques.length}</td>
                          <td className="px-3 py-3 text-tinta-suave tabular-nums">{d.minutos > 0 ? `${d.estimada ? '≈ ' : ''}${d.minutos} min` : '—'}</td>
                          <td className={cn('px-3 py-3 font-medium', lista ? 'text-hecho' : 'text-aviso')}>{lista ? 'Lista' : 'Borrador'}</td>
                          <td className="px-4 py-3 text-tinta-suave">{veces === 0 ? 'Sin asignar' : veces === 1 ? '1 vez' : `${veces} veces`}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="titulo-agenda">
            <h2 id="titulo-agenda" className="text-[17px] font-semibold">
              Próximos 14 días
            </h2>
            {proximas.length === 0 ? (
              <p className="mt-3 text-[14px] text-tinta-suave">No hay sesiones asignadas en los próximos días.</p>
            ) : (
              <ul className="mt-3 divide-y divide-linea border-y border-linea">
                {proximas.map((a) => (
                  <li key={a.id}>
                    <Link to={`/entrenador/alumnos/${a.clienteId}`} className="flex items-baseline justify-between gap-3 py-2.5 text-[14px]">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{nombre(a.clienteId)}</span>
                        <span className="block truncate text-[13px] text-tinta-suave">{titulo(a.planId)}</span>
                      </span>
                      <span className={cn('shrink-0 text-[13px]', a.fecha === hoy ? 'font-semibold' : 'text-tinta-suave')}>
                        {a.fecha === hoy ? 'Hoy' : `${conMayuscula(nombreDia(desdeFechaISO(a.fecha), 'short'))} ${fechaDiaMes(a.fecha)}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
