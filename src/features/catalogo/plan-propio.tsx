import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { Hoja } from '@/core/ui/hoja'
import { cantidadEjercicios } from '@/domain/entrenamiento'
import type { AsignacionRutina, Id } from '@/domain/modelos'
import type { EstadoDia } from '@/domain/semana'
import { useRepositorios } from '@/features/repositorios'
import { useHistorial } from '@/features/sesiones/usar-historial'
import type { FechaISO } from '@/lib/fechas'
import { proximoDia } from './proximo-dia'

/**
 * El plan que eligió el socio, hoy: el día que sigue al último que registró,
 * o el que ya empezó hoy. `estadoDe` dice si ese día ya se hizo hoy.
 */
export function usePlanPropioHoy(asignacion: AsignacionRutina | undefined, clienteId: Id | undefined, hoyISO: FechaISO) {
  const { sesionesLocales } = useRepositorios()
  const historial = useHistorial(asignacion ? clienteId : undefined)
  const deHoy = useQuery({
    queryKey: ['sesiones', 'plan-propio-hoy', clienteId ?? '', hoyISO],
    queryFn: () => sesionesLocales.entreFechas(clienteId as Id, hoyISO, hoyISO),
    enabled: !!asignacion && !!clienteId,
  })
  const deEste = (deHoy.data ?? []).filter((s) => s.asignacionId === asignacion?.id && s.estado !== 'abandonada')
  const empezada = [...deEste].sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0]
  const sugerido = asignacion ? (empezada?.diaId ?? proximoDia(asignacion, historial.data ?? [])) : null
  const estadoDe = (diaId: Id): EstadoDia => {
    const s = deEste.find((x) => x.diaId === diaId)
    return s?.estado === 'completada' ? 'completado' : s?.estado === 'en_curso' ? 'en_curso' : 'programado'
  }
  // Mientras carga el historial no se sabe qué día toca: no se adivina el primero.
  const cargando = !!asignacion && !!clienteId && (historial.isPending || deHoy.isPending)
  return { sugerido: cargando ? null : sugerido, estadoDe, cargando }
}

/** «Cambiar entrenamiento por hoy» con plan propio: otro día del plan, u otra cosa (los sueltos). */
export function HojaCambiarHoy({
  asignacion,
  sugerido,
  actual,
  aOtraCosa,
  alElegir,
  alCerrar,
}: {
  asignacion: AsignacionRutina
  sugerido: Id | null
  actual: Id
  aOtraCosa: string
  alElegir: (diaId: Id) => void
  alCerrar: () => void
}) {
  return (
    <Hoja titulo="Cambiar entrenamiento por hoy" idTitulo="titulo-cambiar-hoy" alCerrar={alCerrar}>
      <p className="mt-1 text-[14px] text-tinta-suave">Otro día de tu plan:</p>
      <ul className="mt-2 border-t border-linea">
        {asignacion.plantilla.dias.map((d, i) => (
          <li key={d.id}>
            <button type="button" onClick={() => alElegir(d.id)} className="flex min-h-[56px] w-full items-center gap-3 border-b border-linea py-3 text-left">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-medium">
                  Día {i + 1} · {d.nombre}
                </span>
                <span className="block truncate text-[13px] text-tinta-suave">
                  {cantidadEjercicios(d)} ejercicios{d.id === sugerido ? ' · el que toca' : ''}
                </span>
              </span>
              {d.id === actual && <Check className="size-5 shrink-0" strokeWidth={2} aria-label="Elegido" />}
            </button>
          </li>
        ))}
      </ul>
      <Link to={aOtraCosa} className="flex min-h-[56px] items-center justify-between gap-3 border-b border-linea text-[16px] active:opacity-70">
        <span className="min-w-0">
          <span className="block truncate font-medium">Otro entrenamiento</span>
          <span className="block truncate text-[13px] text-tinta-suave">Cardio, core, movilidad y más. Tu plan sigue donde estaba.</span>
        </span>
        <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      </Link>
    </Hoja>
  )
}

/** Inicio sin profe ni rutina: elegir un plan según los días que puede entrenar. */
export function SinRutina({ alElegir }: { alElegir: () => void }) {
  return (
    <section aria-labelledby="titulo-sin-rutina" className="animate-aparecer">
      <p className="text-[15px] font-semibold text-accion">Tu plan</p>
      <h2 id="titulo-sin-rutina" className="mt-1 text-[30px] leading-[1.1] font-semibold tracking-[-0.03em]">
        Todavía no tenés una rutina
      </h2>
      <p className="mt-2 text-[15px] text-tinta-suave">
        Elegí un plan según los días que podés entrenar. Si tu profe te arma una, la vas a ver acá.
      </p>
      <Boton ancho className="mt-5 h-12 rounded-[12px]! text-[16px]" onClick={alElegir}>
        Elegí tu plan
      </Boton>
    </section>
  )
}
