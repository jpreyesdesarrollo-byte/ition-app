import { ArrowRight, Check, Clock3, Dumbbell } from 'lucide-react'
import { Boton } from '@/core/ui/boton'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import { sesionDisponible } from '@/domain/sesion-activa'
import type { DiaDeSemana } from '@/domain/semana'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { etiquetaAccionSesion } from './accion-sesion'
import { cuandoEs } from '@/lib/fechas'

interface Props {
  dia: DiaDeSemana
  hoyISO: string
  /** Acción principal. Mientras no exista el registro de sesiones, avisa que no está disponible. */
  alAccion: (dia: DiaDeSemana) => void
}

function Estado({ dia }: { dia: DiaDeSemana }) {
  if (dia.estado === 'completado') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-hecho">
        <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> Completado
      </span>
    )
  }
  if (dia.estado === 'en_curso') return <span className="shrink-0 text-tinta">En curso</span>
  if (dia.estado === 'no_realizado') return <span className="shrink-0">Sin registro</span>
  return null
}

/** Entrenamiento destacado: la foto limpia arriba y, debajo, nombre, datos y botón. */
export function EntrenamientoDelDia({ dia, hoyISO, alAccion }: Props) {
  const e = dia.entrenamiento

  if (!e) {
    return (
      <section aria-labelledby="titulo-entrenamiento" className="animate-aparecer border-y border-linea py-5">
        <p className="text-[13px] text-tinta-suave">{cuandoEs(dia.fecha, hoyISO)}</p>
        <h2 id="titulo-entrenamiento" className="mt-0.5 text-[22px] leading-tight font-semibold tracking-[-0.02em]">
          Descanso
        </h2>
        <p className="mt-1 text-[14px] text-tinta-suave">No hay entrenamiento asignado para este día.</p>
      </section>
    )
  }

  const minutos = estimarDuracionMinutos(e.dia)
  const ejercicios = cantidadEjercicios(e.dia)
  const accion = etiquetaAccionSesion(dia.estado, sesionDisponible(dia.fecha, hoyISO), { corta: true })

  return (
    <section aria-labelledby="titulo-entrenamiento" className="animate-aparecer" key={dia.fecha}>
      <FotoDeEntrenamiento
        categoria={e.dia.categoria}
        fotoPropia={e.foto}
        alt={`Fotografía de ${e.rutina}`}
        sizes="(min-width: 480px) 448px, calc(100vw - 32px)"
        prioridad
        className="aspect-[787/601] rounded-lg"
      />

      <div className="mt-3.5">
        <p className="flex items-center justify-between gap-3 text-[13px] text-tinta-suave">
          <span className="truncate">
            {cuandoEs(dia.fecha, hoyISO)} · {e.rutina}
          </span>
          <Estado dia={dia} />
        </p>
        <h2 id="titulo-entrenamiento" className="mt-0.5 text-[24px] leading-tight font-semibold tracking-[-0.02em]">
          {e.dia.nombre}
        </h2>
        {/* Datos a la izquierda y el botón a la derecha, en la misma fila. En un
            celular muy angosto el botón pasa entero a la fila de abajo: el texto
            nunca se parte. */}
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
            <Boton className="pr-5 pl-6" onClick={() => alAccion(dia)}>
              {accion}
              <ArrowRight className="size-[18px]" strokeWidth={2} aria-hidden />
            </Boton>
          )}
        </div>
      </div>
    </section>
  )
}
