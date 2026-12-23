import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

/**
 * La franja azul y baja del Inicio (lienzos S4 y S6, 23/12/2026): el título en Jost, una línea
 * debajo y la flecha en un círculo blanco. Es un solo link. En pantallas angostas el texto puede
 * ir en dos renglones.
 */
export function FranjaAzul({ titulo, texto, a }: { titulo: string; texto: string; a: string }) {
  return (
    <Link
      to={a}
      className="relative flex items-center gap-3 overflow-hidden rounded-[20px] bg-[linear-gradient(150deg,#0B6A85,var(--marca)_50%,#053A49)] py-3.5 pr-3.5 pl-4 text-white transition-transform active:scale-[.99]"
    >
      <span aria-hidden className="absolute -top-11 right-8 size-[120px] rounded-full border-[18px] border-[rgb(63_198_214/0.16)]" />
      <span className="relative min-w-0 flex-1">
        <span data-varias-lineas className="line-clamp-2 block font-display text-[19px] leading-tight font-light">
          {titulo}
        </span>
        <span data-varias-lineas className="mt-0.5 line-clamp-2 block text-[12.5px] text-white/80">
          {texto}
        </span>
      </span>
      <span aria-hidden className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-marca">
        <ArrowRight className="size-[18px]" strokeWidth={2} />
      </span>
    </Link>
  )
}
