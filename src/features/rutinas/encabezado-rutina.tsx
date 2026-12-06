import type * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

interface Props {
  nombre: string
  /** «Día 2 de 3», «Del club»… arriba del nombre, en mayúsculas finas y turquesa. */
  antetitulo: string
  /** «40 min · 5 ejercicios · 17 series». */
  datos: string
  categoria: CategoriaEntrenamiento | null | undefined
  fotoPropia: string | null
  /** La línea chica al lado de volver: la rutina y cuándo («Fuerza · hoy»). */
  contexto: string
  /** Lo que va a la derecha de esa línea (el estado de la sesión). */
  estado?: React.ReactNode
  alVolver: () => void
}

/**
 * Detalle de la rutina (lienzo A2 compacta, 06/12/2026): volver con la línea de contexto y una
 * tarjeta de resumen como la de Inicio, con la foto chica. Sin foto a todo el ancho.
 */
export function EncabezadoRutina({ nombre, antetitulo, datos, categoria, fotoPropia, contexto, estado, alVolver }: Props) {
  return (
    <div className="pt-[calc(env(safe-area-inset-top)+8px)]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={alVolver}
          aria-label="Volver"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-linea bg-tarjeta text-tinta transition-transform active:scale-95"
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <p className="flex min-w-0 flex-1 items-center justify-between gap-3 text-[13px] text-tinta-suave">
          <span className="truncate">{contexto}</span>
          {estado}
        </p>
      </div>
      <section className="mt-3 flex items-center gap-3 rounded-[20px] border border-linea bg-tarjeta px-3.5 py-3">
        <span data-foto-resumen className="block size-14 shrink-0 overflow-hidden rounded-[14px]">
          <FotoDeEntrenamiento categoria={categoria} fotoPropia={fotoPropia} alt="" decorativa sizes="56px" prioridad className="size-14" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] font-semibold tracking-[0.1em] text-marca-elegido uppercase">{antetitulo}</p>
          <h1 className="font-display text-[27px] leading-[1.08] font-light tracking-[-0.01em] break-words [text-wrap:balance]">{nombre}</h1>
          <p data-testid="datos-rutina" className="truncate text-[13px] text-tinta-suave">
            {datos}
          </p>
        </div>
      </section>
    </div>
  )
}
