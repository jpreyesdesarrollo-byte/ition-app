import { Play } from 'lucide-react'
import { Link } from 'react-router'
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

/** Arriba de Inicio (lienzo K1): la fecha, «Hola, …» y el acceso al perfil. Sin foto de fondo. */
export function Saludo({ fecha, nombre, iniciales, foto }: { fecha: string; nombre: string; iniciales: string; foto: string | null }) {
  return (
    <header className="flex items-center justify-between gap-4 pt-[calc(env(safe-area-inset-top)+8px)]">
      <div className="min-w-0">
        <p className="text-[13px] text-tinta-suave first-letter:uppercase">{fecha}</p>
        <h1 className="mt-0.5 truncate font-display text-[32px] leading-tight font-normal tracking-[-0.01em]">Hola, {nombre}</h1>
      </div>
      <Link to="/cliente/perfil" aria-label="Ir a mi perfil" className="shrink-0 rounded-full">
        {foto ? (
          <img src={foto} alt="" className="size-11 rounded-full object-cover ring-1 ring-linea" />
        ) : (
          <span className="flex size-11 items-center justify-center rounded-full border border-linea bg-superficie text-[14px] font-semibold">
            {iniciales}
          </span>
        )}
      </Link>
    </header>
  )
}

/**
 * Lo de hoy (lienzo K1): una hoja blanca con una foto chica, lo que toca y el
 * botón negro; al lado, el secundario si hay. La foto acompaña, no manda.
 */
export function TarjetaHoy({ datos }: { datos: DatosPortada }) {
  return (
    <section aria-labelledby="titulo-portada" className="animate-aparecer rounded-[20px] border border-linea bg-superficie p-4">
      <div className="flex items-center gap-3.5">
        <FotoDeEntrenamiento
          categoria={datos.categoria}
          fotoPropia={datos.fotoPropia}
          alt=""
          decorativa
          sizes="64px"
          prioridad
          className="size-16 shrink-0 rounded-[14px]"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] font-semibold tracking-[0.1em] text-marca-elegido uppercase">{datos.antetitulo}</p>
          <h2 id="titulo-portada" className="mt-0.5 font-display text-[26px] leading-[1.08] font-light break-words [text-wrap:balance]">
            {datos.titulo}
          </h2>
          <p data-testid="datos-portada" className="mt-0.5 text-[13.5px] text-tinta-suave">
            {datos.subtitulo}
          </p>
        </div>
      </div>
      {datos.avance != null && (
        <div
          role="progressbar"
          aria-label="Avance del entrenamiento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(datos.avance * 100)}
          className="mt-3.5 h-1 overflow-hidden rounded-full bg-linea"
        >
          <div className="h-full rounded-full bg-marca-elegido" style={{ width: `${Math.round(datos.avance * 100)}%` }} />
        </div>
      )}
      <div className="mt-3.5 flex gap-2.5">
        <button
          type="button"
          onClick={datos.boton.alTocar}
          className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-accion px-4 text-[16px] font-medium text-accion-texto active:opacity-85"
        >
          {datos.boton.empezar && <Play aria-hidden className="size-3.5 fill-current" />}
          <span className="truncate">{datos.boton.texto}</span>
        </button>
        {datos.secundario && (
          <button
            type="button"
            onClick={datos.secundario.alTocar}
            className="h-12 shrink-0 rounded-full border border-linea bg-superficie px-4 text-[15px] active:opacity-70"
          >
            {datos.secundario.texto}
          </button>
        )}
      </div>
    </section>
  )
}
