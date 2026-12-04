import { ArrowRight, CalendarClock, Check, ChevronRight } from 'lucide-react'
import { Boton } from '@/core/ui/boton'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import type { DiaEntrenamiento } from '@/domain/modelos'
import type { EstadoDia } from '@/domain/semana'
import { sesionDisponible } from '@/domain/sesion-activa'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { aFechaISO, cuandoEs, desdeFechaISO, fechaDiaMes, nombreDia, sumarDias, type FechaISO } from '@/lib/fechas'

/** «Entrenamiento de hoy», «de mañana», «de ayer» o «del jueves». */
export function etiquetaDelDia(fecha: FechaISO, hoyISO: FechaISO): string {
  const sustantivo = 'Entrenamiento'
  const hoy = desdeFechaISO(hoyISO)
  if (fecha === hoyISO) return `${sustantivo} de hoy`
  if (fecha === aFechaISO(sumarDias(hoy, 1))) return `${sustantivo} de mañana`
  if (fecha === aFechaISO(sumarDias(hoy, -1))) return `${sustantivo} de ayer`
  return `${sustantivo} del ${nombreDia(desdeFechaISO(fecha), 'long')}`
}

/** «Fuerza» o «Movilidad» según la categoría del día; si no, su enfoque. */
export function tipoDeEntrenamiento(dia: Pick<DiaEntrenamiento, 'categoria' | 'enfoque'>): string | null {
  if (dia.categoria?.startsWith('fuerza')) return 'Fuerza'
  if (dia.categoria === 'movilidad') return 'Movilidad'
  return dia.enfoque || null
}

/** «Disponible el jueves 4 de diciembre». */
export function textoDisponibleEl(fecha: FechaISO): string {
  return `Disponible el ${nombreDia(desdeFechaISO(fecha), 'long')} ${fechaDiaMes(fecha)}`
}

interface Props {
  fecha: FechaISO
  hoyISO: FechaISO
  estado: EstadoDia
  dia: DiaEntrenamiento
  /** Foto propia de la rutina; sin foto, la de la biblioteca según la categoría. */
  foto: string | null
  alVerRutina: () => void
  /** «Te sigue en tu rutina · día 2 de 4» cuando la rutina va en orden. */
  contexto?: string | null
}

/**
 * Lo que toca entrenar: la etiqueta del día, el nombre como título, tipo,
 * duración y ejercicios en una línea, la foto panorámica y «Ver rutina».
 * El detalle es el que deja empezar (o no, si el día todavía no llegó).
 */
export function EntrenamientoDelDia({ fecha, hoyISO, estado, dia, foto, alVerRutina, contexto }: Props) {
  const minutos = estimarDuracionMinutos(dia)
  const ejercicios = cantidadEjercicios(dia)
  const datos = [tipoDeEntrenamiento(dia), `${minutos} min`, `${ejercicios} ${ejercicios === 1 ? 'ejercicio' : 'ejercicios'}`].filter(Boolean).join(' · ')
  const futuro = !sesionDisponible(fecha, hoyISO)

  return (
    <section aria-labelledby="titulo-entrenamiento" className="animate-aparecer" key={fecha}>
      <p className="flex items-center justify-between gap-3">
        <span className="truncate text-[15px] font-semibold text-marca-elegido">{etiquetaDelDia(fecha, hoyISO)}</span>
        <Estado estado={estado} />
      </p>
      {contexto && <p className="mt-0.5 truncate text-[14px] text-tinta-suave">{contexto}</p>}
      <h2 id="titulo-entrenamiento" className="mt-1 text-[36px] leading-[1.05] font-semibold tracking-[-0.03em] break-words [text-wrap:balance]">
        {dia.nombre}
      </h2>
      <p data-testid="datos-entrenamiento" className="mt-2 truncate text-[15px] text-tinta-suave">
        {datos}
      </p>
      {futuro && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[14px] whitespace-nowrap text-tinta-suave">
          <CalendarClock className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
          {textoDisponibleEl(fecha)}
        </p>
      )}

      <FotoDeEntrenamiento
        categoria={dia.categoria}
        fotoPropia={foto}
        alt={`Fotografía de ${dia.nombre}`}
        sizes="(min-width: 480px) 440px, calc(100vw - 40px)"
        prioridad
        className="mt-4 aspect-[2.1/1] rounded-[12px]"
      />

      <Boton ancho onClick={alVerRutina} className="mt-4 h-12 justify-between rounded-[12px]! px-5 text-[16px] [&_svg]:size-5">
        Ver rutina
        <ArrowRight strokeWidth={2} aria-hidden />
      </Boton>

    </section>
  )
}

/**
 * Día sin entrenamiento: lo dice, y hoy deja entrenar algo igual. Con días
 * fijos, hoy dice cuándo es el próximo y deja hacerlo hoy.
 */
export function DescansoDelDia({
  fecha,
  hoyISO,
  alEntrenar,
  proximo,
}: {
  fecha: FechaISO
  hoyISO: FechaISO
  alEntrenar?: (() => void) | null
  proximo?: { texto: string; alHacerHoy: () => void } | null
}) {
  return (
    <section aria-labelledby="titulo-entrenamiento" className="animate-aparecer" key={fecha}>
      <p className="text-[15px] font-semibold text-accion">{cuandoEs(fecha, hoyISO)}</p>
      <h2 id="titulo-entrenamiento" className="mt-1 text-[36px] leading-[1.05] font-semibold tracking-[-0.03em]">
        Descanso
      </h2>
      {proximo ? (
        <>
          <p className="mt-2 text-[15px] text-tinta-suave">{proximo.texto}</p>
          <Boton variante="secundario" className="mt-4" onClick={proximo.alHacerHoy}>
            Hacerla hoy
          </Boton>
        </>
      ) : (
        <p className="mt-2 text-[15px] text-tinta-suave">No hay entrenamiento asignado para este día.</p>
      )}
      {alEntrenar && <FilaAccion texto="Entrenar algo hoy" alTocar={alEntrenar} className="mt-4" />}
    </section>
  )
}

/** Acción secundaria: una fila con chevron entre líneas finas, no un segundo botón. */
export function FilaAccion({ texto, alTocar, className }: { texto: string; alTocar: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={alTocar}
      className={`flex min-h-[52px] w-full items-center justify-between gap-3 border-y border-linea text-left text-[16px] active:opacity-70 ${className ?? ''}`}
    >
      <span className="truncate">{texto}</span>
      <ChevronRight className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
    </button>
  )
}

function Estado({ estado }: { estado: EstadoDia }) {
  if (estado === 'completado') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[13px] text-hecho">
        <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> Completado
      </span>
    )
  }
  if (estado === 'en_curso') return <span className="shrink-0 text-[13px] text-tinta">En curso</span>
  if (estado === 'no_realizado') return <span className="shrink-0 text-[13px] text-tinta-suave">Sin registro</span>
  return null
}
