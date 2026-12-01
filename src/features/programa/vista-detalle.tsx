import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import type { AsignacionRutina, DiaEntrenamiento } from '@/domain/modelos'
import { distribucionSemanal, type AvancePrograma, type LimitesPrograma } from '@/domain/programa'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { fechaCompleta as fecha, nombreDia, sumarDias } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'

/** Un lunes cualquiera, para nombrar los días de la semana con Intl. */
const LUNES = new Date(2024, 0, 1)
const nombreDiaSemana = (n: number) => conMayuscula(nombreDia(sumarDias(LUNES, n - 1), 'long'))

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="rounded-[16px] bg-tarjeta px-4 py-3.5">
      <h3 className="text-[13px] font-medium text-tinta-suave">{titulo}</h3>
      <div className="mt-1">{children}</div>
    </section>
  )
}

interface Props {
  asignacion: AsignacionRutina
  objetivo: string | null
  limites: LimitesPrograma
  avance: AvancePrograma
  alAbrirRutina: (dia: DiaEntrenamiento) => void
}

/** Información general del programa, solo con lo que cargó el entrenador. */
export function VistaDetalle({ asignacion: a, objetivo, limites, avance, alAbrirRutina }: Props) {
  const distribucion = distribucionSemanal(a)
  const indicaciones = a.plantilla.dias.filter((d) => d.notas?.trim())
  const enUso = new Set(distribucion.map((x) => x.dia.id))
  const rutinas = a.plantilla.dias.filter((d) => enUso.has(d.id))

  return (
    <div className="space-y-2.5">
      {objetivo && (
        <Bloque titulo="Objetivo">
          <p className="text-[15px] leading-snug">{objetivo}</p>
        </Bloque>
      )}

      <Bloque titulo="Duración">
        <p className="text-[15px] leading-snug">
          {limites.total ? (
            <>
              <span className="font-semibold">{limites.total} semanas</span> · del {fecha(a.fechaInicio)} al {fecha(a.fechaFin!)}
            </>
          ) : (
            <>
              <span className="font-semibold">Sin fecha de fin</span> · desde el {fecha(a.fechaInicio)}
            </>
          )}
        </p>
        <p className="mt-0.5 text-[13.5px] text-tinta-suave">
          {avance.total !== null
            ? `${avance.cumplidas} de ${avance.total} sesiones completadas`
            : `${avance.cumplidas} de ${avance.programadasHastaHoy} sesiones programadas hasta hoy`}
        </p>
      </Bloque>

      <Bloque titulo="Distribución semanal">
        {distribucion.length === 0 ? (
          <p className="text-[14.5px] text-tinta-suave">Sin días asignados todavía.</p>
        ) : (
          <ul className="divide-y divide-linea">
            {distribucion.map(({ diaSemana, dia }) => (
              <li key={diaSemana} className="flex items-center justify-between gap-3 py-1.5 text-[15px]">
                <span className="text-tinta-suave">{nombreDiaSemana(diaSemana)}</span>
                <span className="truncate font-medium">{dia.nombre}</span>
              </li>
            ))}
          </ul>
        )}
      </Bloque>

      {rutinas.length > 0 && (
        <section aria-labelledby="titulo-rutinas" className="pt-2">
          <h3 id="titulo-rutinas" className="text-[17px] font-bold tracking-[-0.01em]">
            Rutinas incluidas
          </h3>
          <ul className="mt-1.5 divide-y divide-linea">
            {rutinas.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => alAbrirRutina(d)} className="flex w-full items-center gap-3 py-2 text-left">
                  <FotoDeEntrenamiento
                    categoria={d.categoria ?? null}
                    fotoPropia={a.plantilla.foto}
                    alt=""
                    sizes="84px"
                    className="h-[54px] w-[84px] shrink-0 rounded-[10px]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15.5px] font-semibold">{d.nombre}</span>
                    <span className="block truncate text-[13px] text-tinta-suave">
                      {d.enfoque} · {cantidadEjercicios(d)} ejercicios · {estimarDuracionMinutos(d)} min aprox.
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-tinta-suave" strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {indicaciones.length > 0 && (
        <Bloque titulo="Indicaciones de tu entrenador">
          <ul className="space-y-2">
            {indicaciones.map((d) => (
              <li key={d.id} className="text-[14.5px] leading-snug">
                <span className="font-semibold">{d.nombre}:</span> {d.notas}
              </li>
            ))}
          </ul>
        </Bloque>
      )}
    </div>
  )
}
