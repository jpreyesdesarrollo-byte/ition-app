import { ChevronLeft, Clock3, Dumbbell } from 'lucide-react'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

interface Props {
  nombre: string
  /** Tipo de entrenamiento (el enfoque del día), si está cargado. */
  tipo: string | null
  minutos: number
  categoria: CategoriaEntrenamiento | null | undefined
  fotoPropia: string | null
  alVolver: () => void
}

/**
 * Foto grande del entrenamiento con el nombre y los datos encima, y el botón
 * para volver. Nivel: no se muestra porque todavía no es un dato de la rutina.
 */
export function EncabezadoRutina({ nombre, tipo, minutos, categoria, fotoPropia, alVolver }: Props) {
  return (
    <FotoDeEntrenamiento
      categoria={categoria}
      fotoPropia={fotoPropia}
      alt={`Fotografía de ${nombre}`}
      sizes="(min-width: 480px) 448px, calc(100vw - 32px)"
      velo
      prioridad
      className="aspect-[850/440] rounded-[20px] text-white"
    >
      <button
        type="button"
        onClick={alVolver}
        aria-label="Volver"
        className="absolute top-3 left-3 flex size-10 items-center justify-center rounded-full bg-white text-[#111] shadow-[0_1px_4px_rgb(0_0_0/0.12)] transition-transform active:scale-95"
      >
        <ChevronLeft className="size-5" strokeWidth={2.25} />
      </button>
      <div className="absolute inset-x-0 bottom-0 px-4 pb-3.5">
        <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.02em]">{nombre}</h1>
        <p className="mt-1.5 flex items-center gap-5 text-[14px] text-white/90">
          {tipo && (
            <span className="inline-flex items-center gap-1.5">
              <Dumbbell aria-hidden className="size-4 rotate-45" strokeWidth={1.9} />
              {tipo}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock3 aria-hidden className="size-4" strokeWidth={1.9} />
            {minutos} min
          </span>
        </p>
      </div>
    </FotoDeEntrenamiento>
  )
}
