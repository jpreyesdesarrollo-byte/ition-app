import * as React from 'react'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import type { SesionPlanificada } from '@/domain/hibrido/modelos'
import { duracionPlan, ETIQUETA_MODALIDAD } from '@/domain/hibrido/plan'
import { crearDesde, crearSesionNueva } from '@/features/hibrido/crear'
import { IconoBloque } from '@/features/hibrido/iconos'
import { useBiblioteca, useEntrenadorActual, useGuardarHibrido, usePlanes } from '@/features/hibrido/usar-hibrido'

/** Plantillas reutilizables: se copian para armar una sesión nueva. */
export default function Plantillas() {
  const navegar = useNavigate()
  const entrenador = useEntrenadorActual()
  const planes = usePlanes(entrenador.data)
  const biblioteca = useBiblioteca()
  const guardar = useGuardarHibrido()
  const [ocupado, setOcupado] = React.useState(false)
  const plantillas = (planes.data ?? []).filter((p) => p.esPlantilla)

  const usar = async (p: SesionPlanificada) => {
    if (!entrenador.data || ocupado) return
    setOcupado(true)
    const copia = crearDesde(p, { entrenadorId: entrenador.data, esPlantilla: false })
    await guardar.plan(copia)
    navegar(`/entrenador/sesiones/${copia.id}`)
  }
  const nueva = async () => {
    if (!entrenador.data || ocupado) return
    setOcupado(true)
    const plan = crearSesionNueva({ entrenadorId: entrenador.data, modalidad: 'hybrid', esPlantilla: true })
    await guardar.plan(plan)
    navegar(`/entrenador/sesiones/${plan.id}`)
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">Plantillas</h1>
          <p className="mt-1 text-[15px] text-tinta-suave">Sesiones modelo para reutilizar. Usar una crea una copia que podés ajustar y asignar.</p>
        </div>
        <Boton variante="secundario" className="border-linea-fuerte" onClick={() => void nueva()}>
          <Plus aria-hidden />
          Nueva plantilla
        </Boton>
      </header>

      {planes.isError || biblioteca.isError ? (
        <div className="mt-10">
          <EstadoError alReintentar={() => void planes.refetch()} />
        </div>
      ) : planes.isPending || biblioteca.isPending ? (
        <div className="mt-10">
          <EstadoCarga />
        </div>
      ) : plantillas.length === 0 ? (
        <EstadoVacio className="mt-8" titulo="Todavía no hay plantillas" texto="Desde cualquier sesión podés usar «Guardar como plantilla»." />
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plantillas.map((p) => {
            const d = duracionPlan(p, biblioteca.data)
            return (
              <li key={p.id} className="flex flex-col rounded-[18px] border border-linea p-5">
                <div className="flex gap-1.5">
                  {p.bloques.slice(0, 5).map((b) => (
                    <span key={b.id} className="flex size-8 items-center justify-center rounded-[9px] bg-tarjeta">
                      <IconoBloque tipo={b.tipo} className="size-4" />
                    </span>
                  ))}
                </div>
                <h2 className="mt-3 text-[18px] leading-tight font-semibold">{p.titulo || 'Plantilla sin título'}</h2>
                <p className="mt-1 text-[13.5px] text-tinta-suave">
                  {ETIQUETA_MODALIDAD[p.modalidad]} · {p.bloques.length} bloques
                  {d.minutos > 0 && ` · ${d.estimada ? '≈ ' : ''}${d.minutos} min`}
                </p>
                {p.configuracionCarrera && <p className="mt-2 text-[12.5px] leading-snug text-aviso">Cargas y alturas sin definir: se configuran según la división.</p>}
                <div className="mt-auto flex gap-2 pt-4">
                  <Boton tamano="chico" disabled={ocupado} onClick={() => void usar(p)}>
                    Usar
                  </Boton>
                  <Link to={`/entrenador/sesiones/${p.id}`} className="flex h-10 items-center rounded-boton px-4 text-[14px] font-medium hover:bg-tarjeta">
                    Editar plantilla
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
