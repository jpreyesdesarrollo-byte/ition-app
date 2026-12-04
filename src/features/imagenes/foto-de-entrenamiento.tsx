import type * as React from 'react'
import { Foto } from '@/core/ui/foto'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { useFotoDeCategoria } from './preferencia'

interface Props {
  /** Categoría del entrenamiento o de la rutina. Sin categoría, se usa la foto propia. */
  categoria: CategoriaEntrenamiento | null | undefined
  /** Foto propia de la rutina, para cuando la biblioteca no tiene una. */
  fotoPropia: string | null
  /** Texto alternativo si se usa la foto propia. */
  alt: string
  /** Ancho que ocupa en pantalla, para elegir el tamaño del archivo. */
  sizes: string
  className?: string
  velo?: boolean
  prioridad?: boolean
  /** Foto de fondo que no agrega información (el texto encima ya la dice): sin texto alternativo. */
  decorativa?: boolean
  children?: React.ReactNode
}

/**
 * Foto de un entrenamiento o una rutina. Si su categoría tiene fotos en la
 * biblioteca, muestra la variante que eligió la persona; si no, la foto
 * propia de la rutina. Es el único lugar donde se toma esa decisión.
 */
export function FotoDeEntrenamiento({ categoria, fotoPropia, alt, sizes, className, velo, prioridad, decorativa, children }: Props) {
  const deBiblioteca = useFotoDeCategoria(categoria)

  if (!deBiblioteca) {
    return (
      <Foto src={fotoPropia} alt={decorativa ? '' : alt} velo={velo ?? false} prioridad={prioridad ?? false} className={className ?? ''}>
        {children}
      </Foto>
    )
  }

  return (
    <Foto
      src={deBiblioteca.src}
      tamanos={deBiblioteca.tamanos}
      sizes={sizes}
      ancho={deBiblioteca.ancho}
      alto={deBiblioteca.alto}
      encuadre={deBiblioteca.encuadre}
      alt={decorativa ? '' : deBiblioteca.descripcion}
      velo={velo ?? false}
      prioridad={prioridad ?? false}
      className={className ?? ''}
    >
      {children}
    </Foto>
  )
}
