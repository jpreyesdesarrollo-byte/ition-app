import * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { AvisoSinConexion } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { useFotoDeCategoria } from '@/features/imagenes/preferencia'
import { cn } from '@/lib/cn'
import { useBarraDeEstado } from '@/lib/use-nativo'

/**
 * Pantalla de un paso, a pantalla completa (lienzo «Pasos con foto», versión 1):
 * la foto de lo que se está eligiendo, desenfocada y con un velo del azul de la
 * marca; arriba, volver y el avance; las opciones en vidrio claro y lo elegido
 * en blanco. Sin barra de abajo.
 */
export function PantallaPaso({
  volverA,
  categoria,
  paso,
  total,
  pie,
  children,
}: {
  volverA: string
  /** Qué foto va de fondo: la de esa categoría de la biblioteca. */
  categoria: CategoriaEntrenamiento
  paso: number
  total: number
  /** El botón final, fijo abajo. */
  pie?: React.ReactNode
  children: React.ReactNode
}) {
  // En el iPhone: la hora y la batería en blanco sobre la foto (o el azul) de arriba.
  useBarraDeEstado('clara')
  const enLinea = useEnLinea()
  const { pathname, key } = useLocation()
  const navegar = useNavigate()
  const foto = useFotoDeCategoria(categoria)
  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="relative min-h-dvh bg-[#0b2a33] text-white">
      <div aria-hidden className="fixed inset-0 overflow-hidden">
        {foto && (
          <img
            src={foto.tamanos[0]?.src ?? foto.src}
            alt=""
            className="size-full scale-110 object-cover blur-[14px] saturate-110"
            style={{ objectPosition: foto.encuadre }}
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,86,109,.62)_0%,rgba(8,28,34,.80)_55%,rgba(8,20,24,.92)_100%)]" />
      </div>
      <div
        className={cn(
          'relative mx-auto max-w-[480px] px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)]',
          pie ? 'pb-[calc(env(safe-area-inset-bottom)+6.5rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+2rem)]',
        )}
      >
        {!enLinea && <AvisoSinConexion />}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (key !== 'default' ? navegar(-1) : navegar(volverA))}
            aria-label="Volver"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/35 transition-transform active:scale-95"
          >
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
          <div className="flex flex-1 gap-1.5" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cn('h-[3px] flex-1 rounded-full', i < paso ? 'bg-white' : 'bg-white/25')} />
            ))}
          </div>
        </div>
        <LimiteErrores clave={pathname}>{children}</LimiteErrores>
      </div>
      {pie && (
        <div className="fixed inset-x-0 bottom-0 z-10 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
          <div className="mx-auto max-w-[480px] px-5">{pie}</div>
        </div>
      )}
    </div>
  )
}

/** Opción de un paso: vidrio claro; elegida, blanca con texto oscuro. */
export function claseOpcionPaso(elegida: boolean): string {
  return cn(
    'rounded-[16px] border text-left transition-colors backdrop-blur-md',
    elegida ? 'border-white bg-white text-tinta' : 'border-white/30 bg-white/[.12] text-white active:bg-white/20',
  )
}

/** El botón final de un paso: pastilla blanca sobre la foto. */
export function BotonPaso({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="flex h-[52px] w-full items-center justify-center rounded-full bg-white text-[16px] font-medium text-tinta transition-opacity active:opacity-80 disabled:opacity-45"
    >
      {children}
    </button>
  )
}
