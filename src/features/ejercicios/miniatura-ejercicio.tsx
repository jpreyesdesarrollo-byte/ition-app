import { Dumbbell } from 'lucide-react'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'

/**
 * Miniatura de un ejercicio: su foto propia si la tiene (según la preferencia
 * visual) o un recurso provisorio que lo dice. Nunca la foto de otro
 * ejercicio como si fuera la demostración correcta.
 */
export function MiniaturaEjercicio({ claveFoto, nombre, className, soloIcono }: { claveFoto: string | null | undefined; nombre: string; className?: string; soloIcono?: boolean }) {
  const foto = useFotoDeEjercicio(claveFoto)
  if (foto) {
    const chica = foto.tamanos[0]?.src ?? foto.src
    return (
      <img
        src={chica}
        alt={`Demostración: ${nombre}`}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: foto.encuadre }}
        className={cn('object-cover', className)}
      />
    )
  }
  return (
    <span
      role="img"
      aria-label={`${nombre}: foto del ejercicio pendiente`}
      className={cn('flex flex-col items-center justify-center gap-0.5 border border-linea bg-fondo text-tinta-tenue', className)}
    >
      <Dumbbell aria-hidden className="size-[18px] rotate-45" strokeWidth={1.6} />
      {!soloIcono && (
        <span aria-hidden className="text-[10px] leading-none">
          Foto pendiente
        </span>
      )}
    </span>
  )
}
