import { ImageOff, TriangleExclamationPoint } from 'lucide-react'
import type { MovimientoBiblioteca } from '@/domain/hibrido/modelos'
import { ETIQUETA_TIPO_MOVIMIENTO } from '@/domain/hibrido/movimientos'
import { Dialogo } from '@/core/ui/dialogo'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'
import { cn } from '@/lib/cn'
import { AVISO_FOTO, fotoDeMovimiento } from './fotos'
import { n } from './formato'

/**
 * Foto 16:9 de un movimiento híbrido. Se muestra entera (sin recortar manos,
 * pies ni el material). Si es provisional o parcial, lo dice debajo.
 */
export function FotoMovimiento({ movimientoId, nombre, className, conAviso = true }: { movimientoId: string; nombre: string; className?: string | undefined; conAviso?: boolean }) {
  const foto = fotoDeMovimiento(movimientoId)
  if (!foto) {
    return (
      <div role="img" aria-label={`${nombre}: sin foto todavía`} className={cn('flex aspect-video flex-col items-center justify-center gap-1.5 rounded-[14px] bg-superficie-hundida text-tinta-tenue', className)}>
        <ImageOff aria-hidden className="size-5" strokeWidth={1.6} />
        <span className="text-[12px]">Sin foto todavía</span>
      </div>
    )
  }
  const aviso = AVISO_FOTO[foto.estado]
  return (
    <figure className={className}>
      <img
        src={foto.src}
        srcSet={`${foto.src720} 720w, ${foto.src} ${foto.ancho}w`}
        sizes="(min-width: 1024px) 560px, 100vw"
        width={foto.ancho}
        height={foto.alto}
        alt={`Demostración: ${nombre}`}
        loading="lazy"
        decoding="async"
        className="aspect-video w-full rounded-[14px] bg-superficie-hundida object-cover"
        style={foto.encuadre ? { objectPosition: foto.encuadre } : undefined}
      />
      {conAviso && aviso && (
        <figcaption className="mt-2 flex items-start gap-1.5 text-[12.5px] leading-snug text-aviso">
          <TriangleExclamationPoint aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={2} />
          {aviso}
        </figcaption>
      )}
    </figure>
  )
}

/** Ficha de un movimiento: foto (o demostración de las rutinas), video solo si existe, instrucciones y referencia. */
export function FichaMovimiento({ movimiento: m, alCerrar }: { movimiento: MovimientoBiblioteca; alCerrar: () => void }) {
  const ref = m.referenciaCompetencia
  return (
    <Dialogo idTitulo="titulo-ficha-movimiento" titulo={m.nombre} alCerrar={alCerrar}>
      <div className="space-y-4">
        {m.origen === 'general' ? (
          <DemostracionEjercicio claveFoto={m.claveFoto ?? null} nombre={m.nombre} />
        ) : (
          <FotoMovimiento movimientoId={m.id} nombre={m.nombre} />
        )}
        {m.videoUrl && (
          <video controls playsInline preload="metadata" src={m.videoUrl} className="aspect-video w-full rounded-[14px] bg-black">
            <track kind="captions" />
          </video>
        )}
        {m.instrucciones && <p className="text-[15px] leading-relaxed">{m.instrucciones}</p>}
        <dl className="divide-y divide-linea border-y border-linea text-[14px]">
          <Dato termino="Tipo" valor={ETIQUETA_TIPO_MOVIMIENTO[m.tipo]} />
          <Dato termino="Equipamiento" valor={m.equipamiento.join(', ')} />
          {ref && (
            <Dato
              termino="Referencia de competencia"
              valor={`${n(ref.valor)} ${ref.unidad === 'm' ? 'm' : 'repeticiones'}${ref.tramos ? ` × ${ref.tramos} tramos` : ''}`}
            />
          )}
        </dl>
        {ref && <p className="text-[12.5px] leading-snug text-tinta-tenue">La referencia es el formato de carrera; cada sesión usa las distancias que indique tu entrenador.</p>}
      </div>
    </Dialogo>
  )
}

function Dato({ termino, valor }: { termino: string; valor: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-tinta-suave">{termino}</dt>
      <dd className="text-right font-medium">{valor}</dd>
    </div>
  )
}
