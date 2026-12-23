import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { useFotoDeCategoria } from './preferencia'

/**
 * Fondo a pantalla completa (lienzo V3, 23/12/2026): la foto desenfocada con el velo del azul de
 * la marca, como el ingreso y los pasos con foto. Va fijo detrás del contenido; la hora y la
 * batería quedan en blanco encima (`useBarraDeEstado('clara')` en la pantalla).
 */
export function FondoFoto({
  categoria,
  fotoPropia,
  src,
  encuadre,
  fijo = true,
}: {
  categoria?: CategoriaEntrenamiento | null | undefined
  fotoPropia?: string | null | undefined
  /** Una foto ya resuelta (la de un ejercicio); si no, la propia o la de la categoría. */
  src?: string | null | undefined
  encuadre?: string | undefined
  fijo?: boolean
}) {
  const deCategoria = useFotoDeCategoria(categoria ?? null)
  const imagen = src ?? fotoPropia ?? deCategoria?.tamanos[0]?.src ?? deCategoria?.src ?? null
  return (
    <div aria-hidden className={`${fijo ? 'fixed' : 'absolute'} inset-0 overflow-hidden bg-[#05242d]`}>
      {imagen && (
        <img src={imagen} alt="" className="size-full scale-110 object-cover blur-[6px] saturate-90" style={{ objectPosition: encuadre ?? deCategoria?.encuadre }} />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,86,109,.58)_0%,rgba(6,58,73,.82)_40%,rgba(5,36,45,.95)_100%)]" />
    </div>
  )
}

/** Vidrio claro sobre la foto: cuadros, filas y botones secundarios. */
export const VIDRIO = 'border border-white/45 bg-white/15 backdrop-blur-md'
