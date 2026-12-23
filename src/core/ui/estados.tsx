import type * as React from 'react'
import { CloudOff, RefreshCw, WifiOff } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Boton } from './boton'

/** Bloque gris cálido que late mientras carga. */
export function Esqueleto({ className, ...resto }: { className?: string; 'data-esqueleto'?: string }) {
  return <div aria-hidden {...resto} className={cn('animate-pulse rounded-md bg-superficie-hundida', className)} />
}

export function EstadoCarga({ etiqueta = 'Cargando', children }: { etiqueta?: string; children?: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{etiqueta}</span>
      {children ?? (
        <div className="space-y-4">
          <Esqueleto className="h-8 w-2/3" />
          <Esqueleto className="h-64 w-full" />
          <Esqueleto className="h-4 w-1/2" />
        </div>
      )}
    </div>
  )
}

interface EstadoMensajeProps {
  titulo: string
  texto?: string
  accion?: React.ReactNode
  icono?: React.ReactNode
  className?: string
}

function EstadoMensaje({ titulo, texto, accion, icono, className }: EstadoMensajeProps) {
  return (
    <div className={cn('flex flex-col items-start gap-3 border-t border-linea py-8', className)}>
      {icono && <div className="text-tinta-suave [&_svg]:size-5 [&_svg]:stroke-[1.5]">{icono}</div>}
      <h2 className="text-[19px] font-semibold leading-tight tracking-[-0.02em]">{titulo}</h2>
      {texto && <p className="max-w-[34ch] text-[15px] leading-relaxed text-tinta-suave">{texto}</p>}
      {accion && <div className="pt-2">{accion}</div>}
    </div>
  )
}

export function EstadoError({ texto, alReintentar }: { texto?: string; alReintentar?: () => void }) {
  return (
    <div role="alert">
      <EstadoMensaje
        titulo="No pudimos cargar esto"
        texto={texto ?? 'Revisá la conexión y probá de nuevo.'}
        accion={
          alReintentar && (
            <Boton variante="secundario" tamano="chico" onClick={alReintentar}>
              <RefreshCw /> Reintentar
            </Boton>
          )
        }
      />
    </div>
  )
}

export function EstadoVacio(props: EstadoMensajeProps) {
  return <EstadoMensaje {...props} />
}

/** Franja fina que avisa que no hay conexión. Sale de la red real del dispositivo. */
export function AvisoSinConexion({ className }: { className?: string }) {
  return (
    <div role="status" className={cn('flex items-center gap-2.5 border-b border-linea py-2.5 text-[13px] text-tinta-suave', className)}>
      <WifiOff className="size-3.5 stroke-[1.5]" />
      Sin conexión. Lo que ya está cargado se puede seguir viendo.
    </div>
  )
}

/**
 * Datos guardados en el dispositivo que todavía no llegaron al servidor.
 * Se muestra SOLO cuando exista la sincronización real: hasta entonces no se
 * usa en ninguna pantalla.
 */
export function AvisoPendienteSincronizar({ pendientes, className }: { pendientes: number; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center gap-2.5 border-b border-linea py-2.5 text-[13px] text-tinta-suave', className)}>
      <CloudOff className="size-3.5 stroke-[1.5]" />
      {pendientes === 1 ? '1 registro guardado en este dispositivo, pendiente de enviar.' : `${pendientes} registros guardados en este dispositivo, pendientes de enviar.`}
    </div>
  )
}
