import { Play } from 'lucide-react'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

export interface DatosPortada {
  /** «Te sigue en tu rutina · día 2 de 4»: va en mayúsculas finas, en turquesa. */
  antetitulo: string
  titulo: string
  subtitulo: string
  /** Solo en curso: cuánto del entrenamiento ya está hecho (0 a 1). */
  avance?: number | null
  /** El botón negro. */
  boton: { texto: string; alTocar: () => void; empezar?: boolean }
  /** El secundario, blanco con borde, al lado (p. ej. «Ver rutina»). */
  secundario?: { texto: string; alTocar: () => void } | null
  categoria: CategoriaEntrenamiento | null
  fotoPropia: string | null
}

/**
 * Lo de hoy (lienzo F2): la foto del ejercicio con un velo de la marca, lo que toca encima y dos
 * botones de la misma altura: el principal blanco y el secundario de vidrio. Todos los casos
 * (en curso, hecho, le toca, descanso, sin rutina…) salen de `textosDeHero`.
 */
export function PortadaHoy({ datos }: { datos: DatosPortada }) {
  return (
    <section aria-labelledby="titulo-portada" className="animate-aparecer">
      <FotoDeEntrenamiento
        categoria={datos.categoria}
        fotoPropia={datos.fotoPropia}
        alt=""
        decorativa
        sizes="(max-width: 480px) 100vw, 480px"
        prioridad
        className="relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[24px] bg-[#0B2A35] p-[18px] text-white"
      >
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(11_42_53/0.12)_8%,rgb(11_42_53/0.55)_48%,rgb(11_42_53/0.9)_100%)]" />
        <p className="absolute top-3.5 left-4 max-w-[calc(100%-32px)] truncate rounded-full border border-white/50 bg-white/15 px-2.5 py-1 text-[12px] backdrop-blur-sm">
          {datos.antetitulo}
        </p>
        <h2 id="titulo-portada" className="font-display text-[28px] leading-[1.1] font-light break-words [text-wrap:balance]">
          {datos.titulo}
        </h2>
        <p data-testid="datos-portada" className="mt-1 text-[13.5px] text-white/85">
          {datos.subtitulo}
        </p>
        {datos.avance != null && (
          <div
            role="progressbar"
            aria-label="Avance del entrenamiento"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(datos.avance * 100)}
            className="mt-3 h-1 overflow-hidden rounded-full bg-white/25"
          >
            <div className="h-full rounded-full bg-white" style={{ width: `${Math.round(datos.avance * 100)}%` }} />
          </div>
        )}
        <div className="mt-3.5 flex gap-2">
          <button
            type="button"
            onClick={datos.boton.alTocar}
            className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[15px] font-semibold text-marca active:opacity-85"
          >
            {datos.boton.empezar && <Play aria-hidden className="size-3.5 fill-current" />}
            <span className="truncate">{datos.boton.texto}</span>
          </button>
          {datos.secundario && (
            <button
              type="button"
              onClick={datos.secundario.alTocar}
              className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full border border-white/55 bg-white/15 px-4 text-[15px] font-medium whitespace-nowrap backdrop-blur-sm active:opacity-80"
            >
              {datos.secundario.texto}
            </button>
          )}
        </div>
      </FotoDeEntrenamiento>
    </section>
  )
}
