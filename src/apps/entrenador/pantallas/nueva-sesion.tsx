import * as React from 'react'
import { ArrowLeft, Blocks, Dumbbell, LayoutTemplate, Repeat } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import type { Modalidad } from '@/domain/hibrido/modelos'
import { crearSesionNueva } from '@/features/hibrido/crear'
import { useEntrenadorActual, useGuardarHibrido } from '@/features/hibrido/usar-hibrido'

const OPCIONES: { modalidad: Modalidad; titulo: string; texto: string; icono: typeof Dumbbell }[] = [
  { modalidad: 'strength', titulo: 'Entrenamiento tradicional', texto: 'Fuerza por series, repeticiones, carga y descanso.', icono: Dumbbell },
  { modalidad: 'hybrid', titulo: 'Entrenamiento híbrido', texto: 'Bloques de carrera, estaciones, circuitos, intervalos y tiempos.', icono: Repeat },
  { modalidad: 'mixed', titulo: 'Sesión combinada', texto: 'Un circuito híbrido y fuerza tradicional en la misma sesión.', icono: Blocks },
]

/** Nueva sesión: tradicional, híbrida, combinada o desde una plantilla. */
export default function NuevaSesion() {
  const navegar = useNavigate()
  const entrenador = useEntrenadorActual()
  const guardar = useGuardarHibrido()
  const [creando, setCreando] = React.useState(false)

  const crear = async (modalidad: Modalidad) => {
    if (!entrenador.data || creando) return
    setCreando(true)
    const plan = crearSesionNueva({ entrenadorId: entrenador.data, modalidad })
    await guardar.plan(plan)
    navegar(`/entrenador/sesiones/${plan.id}`, { replace: true })
  }

  return (
    <div className="max-w-[860px]">
      <Link to="/entrenador" className="inline-flex items-center gap-1.5 text-[14px] text-tinta-suave hover:text-tinta">
        <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
        Sesiones
      </Link>
      <h1 className="mt-3 text-[32px] leading-tight font-semibold tracking-[-0.025em]">Nueva sesión</h1>
      <p className="mt-1 text-[15px] text-tinta-suave">Elegí cómo arrancar. La modalidad se puede cambiar después; las rutinas de tus alumnos no cambian.</p>

      <ul className="mt-7 grid gap-3 sm:grid-cols-3">
        {OPCIONES.map((o) => (
          <li key={o.modalidad}>
            <button
              type="button"
              disabled={creando}
              onClick={() => void crear(o.modalidad)}
              className="flex h-full w-full flex-col items-start gap-3 rounded-[18px] border border-linea p-5 text-left transition-colors hover:border-tinta disabled:opacity-50"
            >
              <span className="flex size-11 items-center justify-center rounded-[12px] bg-tarjeta">
                <o.icono aria-hidden className="size-5" strokeWidth={1.7} />
              </span>
              <span className="text-[17px] leading-tight font-semibold">{o.titulo}</span>
              <span className="text-[14px] leading-snug text-tinta-suave">{o.texto}</span>
            </button>
          </li>
        ))}
      </ul>

      <Link
        to="/entrenador/plantillas"
        className="mt-3 flex items-center gap-3 rounded-[18px] border border-dashed border-linea-fuerte p-5 text-[15px] transition-colors hover:border-tinta"
      >
        <LayoutTemplate aria-hidden className="size-5" strokeWidth={1.7} />
        <span>
          <span className="font-semibold">Desde una plantilla</span>
          <span className="block text-[14px] text-tinta-suave">Por ejemplo, la simulación de carrera.</span>
        </span>
      </Link>
    </div>
  )
}
