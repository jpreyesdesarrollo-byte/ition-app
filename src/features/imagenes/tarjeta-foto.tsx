import type * as React from 'react'
import { Foto } from '@/core/ui/foto'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { cn } from '@/lib/cn'
import { FotoDeEntrenamiento } from './foto-de-entrenamiento'
import { useFotoDeEjercicio } from './preferencia'

interface Props {
  /** Foto del ejercicio de la biblioteca; si no tiene, se usa la de la categoría. */
  claveFoto?: string | null | undefined
  categoria?: CategoriaEntrenamiento | null | undefined
  /** Tamaño y redondeo. */
  className?: string | undefined
  /** Más apagada (lo ya hecho). */
  atenuada?: boolean | undefined
  /** Lo que va arriba a la izquierda (estado, día). */
  arriba?: React.ReactNode
  children?: React.ReactNode
}

/**
 * Tarjeta con foto (lienzo R3, M3, F1): la foto con el velo de la marca de
 * arriba hacia abajo y el texto en blanco abajo a la izquierda. La foto es
 * de fondo: el texto encima ya dice qué es.
 */
export function TarjetaFoto({ claveFoto, categoria = null, className, atenuada, arriba, children }: Props) {
  const deEjercicio = useFotoDeEjercicio(claveFoto)
  const clase = cn('rounded-[22px] text-white', atenuada && '[&_img]:saturate-[.55]', className)
  const contenido = (
    <>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(7_86_109/0.22)_0%,rgb(8_28_34/0.86)_100%)]" />
      {arriba && <div className="absolute inset-x-0 top-0 p-3.5">{arriba}</div>}
      <div className="absolute inset-x-0 bottom-0 p-3.5">{children}</div>
    </>
  )
  if (deEjercicio) {
    return (
      <Foto
        src={deEjercicio.src}
        tamanos={deEjercicio.tamanos}
        sizes="240px"
        ancho={deEjercicio.ancho}
        alto={deEjercicio.alto}
        encuadre={deEjercicio.encuadre}
        alt=""
        className={clase}
      >
        {contenido}
      </Foto>
    )
  }
  return (
    <FotoDeEntrenamiento categoria={categoria} fotoPropia={null} alt="" decorativa sizes="240px" className={clase}>
      {contenido}
    </FotoDeEntrenamiento>
  )
}
