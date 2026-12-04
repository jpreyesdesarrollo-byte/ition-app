import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

export interface DatosPortada {
  /** «Te sigue en tu rutina · día 2 de 4»: va en mayúsculas finas. */
  antetitulo: string
  titulo: string
  subtitulo: string
  /** Solo en curso: cuánto del entrenamiento ya está hecho (0 a 1). */
  avance?: number | null
  boton: { texto: string; alTocar: () => void }
  categoria: CategoriaEntrenamiento | null
  fotoPropia: string | null
}

/**
 * Lo primero de Inicio (lienzo «Inicio 1 · todos los casos»): la foto a todo el
 * ancho con el saludo arriba y, abajo, una sola cosa para hacer hoy con su
 * botón blanco en pastilla.
 */
export function Portada({
  fecha,
  nombre,
  iniciales,
  foto,
  datos,
}: {
  fecha: string
  nombre: string
  iniciales: string
  foto: string | null
  datos: DatosPortada
}) {
  return (
    <FotoDeEntrenamiento
      categoria={datos.categoria}
      fotoPropia={datos.fotoPropia}
      alt=""
      decorativa
      sizes="(min-width: 480px) 480px, 100vw"
      prioridad
      className="-mx-4 -mt-4 rounded-b-[28px] text-white"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(8_20_24/0.55)_0%,rgb(8_20_24/0.18)_32%,rgb(8_20_24/0.35)_55%,rgb(8_20_24/0.9)_100%)]"
      />
      <div className="flex min-h-[440px] flex-col justify-between px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-6">
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] text-white/80 first-letter:uppercase">{fecha}</p>
            <h1 className="mt-0.5 truncate font-display text-[24px] leading-tight font-medium tracking-[-0.01em]">Hola, {nombre}</h1>
          </div>
          <Link to="/cliente/perfil" aria-label="Ir a mi perfil" className="shrink-0 rounded-full">
            {foto ? (
              <img src={foto} alt="" className="size-11 rounded-full object-cover ring-1 ring-white/70" />
            ) : (
              <span className="flex size-11 items-center justify-center rounded-full border border-white/70 text-[14px] font-semibold">
                {iniciales}
              </span>
            )}
          </Link>
        </header>

        <section aria-labelledby="titulo-portada" className="animate-aparecer pt-16">
          <p className="truncate text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{datos.antetitulo}</p>
          <h2
            id="titulo-portada"
            className="mt-1.5 font-display text-[42px] leading-[1.02] font-normal tracking-[-0.02em] break-words [text-wrap:balance]"
          >
            {datos.titulo}
          </h2>
          <p data-testid="datos-portada" className="mt-2 text-[15px] text-white/85">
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
          <button
            type="button"
            onClick={datos.boton.alTocar}
            className="mt-5 flex h-12 w-full items-center justify-between rounded-full bg-white px-5 text-[16px] font-medium text-tinta active:opacity-80"
          >
            {datos.boton.texto}
            <ArrowRight className="size-5" strokeWidth={2} aria-hidden />
          </button>
        </section>
      </div>
    </FotoDeEntrenamiento>
  )
}
