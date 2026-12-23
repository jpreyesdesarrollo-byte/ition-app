import { UserRound } from 'lucide-react'
import { Link } from 'react-router'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

/** «¿Tenés profe?» en una hoja (lienzo S4): cuando le arme la rutina, la ve en el Inicio. */
export function HojaProfe() {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-linea bg-superficie px-4 py-3.5">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-marca-elegido text-marca-elegido">
        <UserRound className="size-[18px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0">
        <span className="block text-[14.5px] font-semibold">¿Tenés profe?</span>
        <span className="mt-px block text-[13px] text-tinta-suave">Cuando te arme la rutina, la vas a ver acá arriba.</span>
      </span>
    </div>
  )
}

interface Opcion {
  titulo: string
  texto: string
  a: string
  categoria: CategoriaEntrenamiento
}

/** «Mientras tanto» (lienzo S4): dos fotos para tocar. */
export function MientrasTanto({ opciones }: { opciones: readonly Opcion[] }) {
  return (
    <section aria-labelledby="titulo-mientras-tanto">
      <h2 id="titulo-mientras-tanto" className="px-1 font-display text-[22px] font-normal">
        Mientras tanto
      </h2>
      <ul className="mt-2.5 grid grid-cols-2 gap-2.5">
        {opciones.map((o) => (
          <li key={o.titulo}>
            <Link to={o.a} className="block rounded-[20px] active:opacity-85">
              <FotoDeEntrenamiento
                categoria={o.categoria}
                fotoPropia={null}
                alt=""
                decorativa
                sizes="(max-width: 480px) 50vw, 240px"
                className="relative flex h-[180px] items-end overflow-hidden rounded-[20px] bg-[#0B2A35] p-3.5 text-white"
              >
                <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(11_42_53/0)_30%,rgb(11_42_53/0.9))]" />
                <span className="min-w-0">
                  <span className="block text-[16px] leading-tight font-semibold" data-varias-lineas>
                    {o.titulo}
                  </span>
                  <span className="mt-1 block truncate text-[12px] text-white/85">{o.texto}</span>
                </span>
              </FotoDeEntrenamiento>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
