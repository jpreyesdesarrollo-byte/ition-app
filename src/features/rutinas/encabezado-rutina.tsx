import { ChevronLeft } from 'lucide-react'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

interface Props {
  nombre: string
  /** «Día 2 de 3», «Del club»… va arriba del nombre, en mayúsculas finas. */
  antetitulo: string
  /** «Fuerza · 45 min · 6 ejercicios». */
  datos: string
  categoria: CategoriaEntrenamiento | null | undefined
  fotoPropia: string | null
  alVolver: () => void
}

/**
 * Detalle de la rutina (lienzo, opción A): la foto a todo el ancho con el
 * nombre del día en grande. La hoja blanca de abajo sube sobre la foto.
 */
export function EncabezadoRutina({ nombre, antetitulo, datos, categoria, fotoPropia, alVolver }: Props) {
  return (
    <FotoDeEntrenamiento
      categoria={categoria}
      fotoPropia={fotoPropia}
      alt=""
      decorativa
      sizes="(min-width: 480px) 480px, 100vw"
      prioridad
      className="-mx-4 text-white"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(8_20_24/0.45)_0%,rgb(8_20_24/0.05)_35%,rgb(8_20_24/0.78)_100%)]"
      />
      <div className="flex min-h-[392px] flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-12">
        <button
          type="button"
          onClick={alVolver}
          aria-label="Volver"
          className="flex size-11 items-center justify-center rounded-full border border-white/50 text-white transition-transform active:scale-95"
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <div>
          <p className="truncate text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{antetitulo}</p>
          <h1 className="mt-1.5 font-display text-[44px] leading-[1.02] font-normal tracking-[-0.02em] break-words [text-wrap:balance]">
            {nombre}
          </h1>
          <p className="mt-1.5 text-[15px] text-white/85">{datos}</p>
        </div>
      </div>
    </FotoDeEntrenamiento>
  )
}
