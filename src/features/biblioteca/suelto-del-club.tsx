import * as React from 'react'
import type { AsignacionRutina, Id } from '@/domain/modelos'
import { queToca } from '@/domain/seguimiento'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { aFechaISO } from '@/lib/fechas'
import { textoEquipo, textoZona } from './modelos'

/** «Qué trabaja» de una rutina del club: zonas y equipo, del catálogo. */
export function QueTrabaja({ asignacion, clara = false }: { asignacion: AsignacionRutina; clara?: boolean }) {
  const catalogo = useCatalogo()
  const item = catalogo.data?.sueltos.find((s) => `suelto:${s.id}` === asignacion.id)
  if (!item?.zonas?.length) return null
  return (
    <section aria-labelledby="titulo-que-trabaja" className="mt-4">
      <h2 id="titulo-que-trabaja" className={clara ? 'text-[13.5px] font-medium text-white/70' : 'text-[13.5px] font-medium text-tinta-suave'}>
        Qué trabaja
      </h2>
      <p className="mt-0.5 text-[15px]">
        {[item.zonas.map(textoZona).join(', '), item.equipo ? textoEquipo(item.equipo) : null].filter(Boolean).join(' · ')}
      </p>
    </section>
  )
}

/**
 * Lo que sigue en la rutina del socio después de una del club: la del club no
 * mueve el día que toca. Sin rutina, null.
 */
export function useSigueEnTuRutina(clienteId: Id | undefined): string | null {
  const [hoy] = React.useState(() => new Date())
  const asignaciones = useAsignacionesDelCliente(clienteId)
  const historial = useHistorial(clienteId)
  if (!asignaciones.data || !historial.data) return null
  const enCurso = programasEnCurso(asignaciones.data, aFechaISO(hoy)).filter((a) => a.origen !== 'suelto')
  const rutina = enCurso.find((a) => a.origen !== 'socio') ?? enCurso[0]
  if (!rutina) return null
  const t = queToca(rutina, historial.data, hoy)
  return rutina.plantilla.dias.find((d) => d.id === t.diaId)?.nombre ?? null
}
