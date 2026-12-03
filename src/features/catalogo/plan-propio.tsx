import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, ChevronRight, Clock3, Dumbbell } from 'lucide-react'
import { Link } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { Hoja } from '@/core/ui/hoja'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import type { AsignacionRutina, Id } from '@/domain/modelos'
import type { EstadoDia } from '@/domain/semana'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { useRepositorios } from '@/features/repositorios'
import { etiquetaAccionSesion } from '@/features/sesiones/accion-sesion'
import { useHistorial } from '@/features/sesiones/usar-historial'
import type { FechaISO } from '@/lib/fechas'
import { proximoDia } from './proximo-dia'

interface Props {
  asignacion: AsignacionRutina
  clienteId: Id
  hoyISO: FechaISO
  alAbrir: (diaId: Id) => void
}

/**
 * Inicio de quien eligió su plan: el día que sigue al último que registró
 * (o el que ya empezó hoy), y la opción de hacer otro día del mismo plan.
 */
export function PlanPropio({ asignacion, clienteId, hoyISO, alAbrir }: Props) {
  const { sesionesLocales } = useRepositorios()
  const historial = useHistorial(clienteId)
  const deHoy = useQuery({
    queryKey: ['sesiones', 'plan-propio-hoy', clienteId, hoyISO],
    queryFn: () => sesionesLocales.entreFechas(clienteId, hoyISO, hoyISO),
  })
  const [elegido, setElegido] = React.useState<Id | null>(null)
  const [cambiando, setCambiando] = React.useState(false)

  const sesionHoy = (deHoy.data ?? [])
    .filter((s) => s.asignacionId === asignacion.id && s.estado !== 'abandonada')
    .sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0]
  const sugerido = sesionHoy?.diaId ?? proximoDia(asignacion, historial.data ?? [])
  const dias = asignacion.plantilla.dias
  const diaId = elegido ?? sugerido
  const indice = Math.max(0, dias.findIndex((d) => d.id === diaId))
  const dia = dias[indice]
  if (!dia) return null

  const hecha = (deHoy.data ?? []).find((s) => s.asignacionId === asignacion.id && s.diaId === dia.id && s.estado !== 'abandonada')
  const estado: EstadoDia = hecha?.estado === 'completada' ? 'completado' : hecha?.estado === 'en_curso' ? 'en_curso' : 'programado'
  const accion = etiquetaAccionSesion(estado, true, { corta: true })
  const minutos = estimarDuracionMinutos(dia)
  const ejercicios = cantidadEjercicios(dia)

  return (
    <section aria-labelledby="titulo-plan-propio" className="animate-aparecer">
      <FotoDeEntrenamiento
        categoria={dia.categoria}
        fotoPropia={asignacion.plantilla.foto}
        alt={`Fotografía de ${dia.nombre}`}
        sizes="(min-width: 480px) 448px, calc(100vw - 32px)"
        prioridad
        className="aspect-[787/601] rounded-lg"
      />
      <div className="mt-3.5">
        <p className="flex items-center justify-between gap-3 text-[13px] text-tinta-suave">
          <span className="flex min-w-0 gap-1">
            <span className="shrink-0">{elegido && elegido !== sugerido ? 'Elegiste' : 'Hoy te toca'}</span>
            <span className="truncate">· {asignacion.plantilla.nombre}</span>
          </span>
          {estado === 'completado' ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-hecho">
              <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> Completado
            </span>
          ) : estado === 'en_curso' ? (
            <span className="shrink-0 text-tinta">En curso</span>
          ) : null}
        </p>
        <h2 id="titulo-plan-propio" className="mt-0.5 text-[24px] leading-tight font-semibold tracking-[-0.02em]">
          {dia.nombre}
        </h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div data-testid="datos-entrenamiento" className="flex flex-col gap-1 text-[14px] whitespace-nowrap text-tinta-suave">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-[17px]" strokeWidth={1.75} aria-hidden />
              <span>
                <span className="font-medium text-tinta">{minutos} min</span> aprox.
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Dumbbell className="size-[17px] rotate-45" strokeWidth={1.75} aria-hidden />
              <span>
                <span className="font-medium text-tinta">{ejercicios}</span> {ejercicios === 1 ? 'ejercicio' : 'ejercicios'}
              </span>
            </span>
          </div>
          {accion && (
            <Boton className="pr-5 pl-6" onClick={() => alAbrir(dia.id)}>
              {accion}
              <ArrowRight className="size-[18px]" strokeWidth={2} aria-hidden />
            </Boton>
          )}
        </div>
        <p className="mt-3 flex items-center justify-between gap-3 text-[14px] text-tinta-suave">
          <span className="whitespace-nowrap">
            Día {indice + 1} de {dias.length}
          </span>
          {dias.length > 1 && (
            <button type="button" onClick={() => setCambiando(true)} className="h-11 whitespace-nowrap text-tinta underline-offset-4 hover:underline">
              Cambiar día
            </button>
          )}
        </p>
      </div>

      {cambiando && (
        <Hoja titulo="¿Qué día hacés hoy?" idTitulo="titulo-cambiar-dia" alCerrar={() => setCambiando(false)}>
          <ul className="mt-3 border-t border-linea">
            {dias.map((d, i) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => {
                    setElegido(d.id === sugerido ? null : d.id)
                    setCambiando(false)
                  }}
                  className="flex min-h-[56px] w-full items-center gap-3 border-b border-linea py-3 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-medium">
                      Día {i + 1} · {d.nombre}
                    </span>
                    <span className="block text-[13px] text-tinta-suave">
                      {cantidadEjercicios(d)} ejercicios{d.id === sugerido ? ' · el que toca' : ''}
                    </span>
                  </span>
                  {d.id === dia.id && <Check className="size-5 shrink-0" strokeWidth={2} aria-label="Elegido" />}
                </button>
              </li>
            ))}
          </ul>
        </Hoja>
      )}
    </section>
  )
}

/** Inicio sin profe ni rutina: elegir un plan según los días que puede entrenar. */
export function SinRutina({ alElegir }: { alElegir: () => void }) {
  return (
    <section aria-labelledby="titulo-sin-rutina" className="animate-aparecer border-y border-linea py-6">
      <h2 id="titulo-sin-rutina" className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">
        Todavía no tenés una rutina
      </h2>
      <p className="mt-2 text-[15px] text-tinta-suave">
        Elegí un plan según los días que podés entrenar. Si tu profe te arma una, la vas a ver acá.
      </p>
      <Boton className="mt-5" onClick={alElegir}>
        Elegí tu plan
      </Boton>
    </section>
  )
}

/** «¿Hoy querés hacer otra cosa?»: una línea discreta, no un segundo botón. */
export function OtraCosa({ a }: { a: string }) {
  return (
    <Link to={a} className="flex min-h-[52px] items-center justify-between gap-3 border-y border-linea text-[15px] active:opacity-70">
      ¿Hoy querés hacer otra cosa?
      <ChevronRight className="size-4 shrink-0 text-tinta-suave" aria-hidden />
    </Link>
  )
}
