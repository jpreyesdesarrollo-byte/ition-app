import { Link } from 'react-router'
import { TIEMPOS } from '@/features/biblioteca/modelos'

/**
 * «¿Cuánto tiempo tenés hoy?» (lienzo L1, 06/12/2026): entrar a «¿Hoy otra cosa?» por el
 * tiempo, con un toque. Lleva el tiempo elegido; la zona y el equipo se eligen después.
 */
export function TiempoHoy({ aTiempo, aZona }: { aTiempo: (minutos: number) => string; aZona: string }) {
  return (
    <section aria-labelledby="titulo-tiempo-hoy" className="rounded-[20px] border border-linea bg-superficie p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h2 id="titulo-tiempo-hoy" className="text-[15px] font-semibold">
          ¿Cuánto tiempo tenés hoy?
        </h2>
        <Link to={aZona} className="text-[13px] whitespace-nowrap text-tinta-suave underline-offset-4 hover:underline">
          o elegí la zona
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {TIEMPOS.map((m) => (
          <Link
            key={m}
            to={aTiempo(m)}
            className="flex h-11 items-center justify-center rounded-full border border-linea bg-tarjeta text-[15px] tabular-nums active:scale-[0.98]"
          >
            {m >= 60 ? `${m / 60} h` : `${m} min`}
          </Link>
        ))}
      </div>
    </section>
  )
}
