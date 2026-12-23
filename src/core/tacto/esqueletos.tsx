import { Esqueleto } from '@/core/ui/estados'

/**
 * Mientras carga, la forma de la pantalla que viene (tacto de iPhone, 23/12/2026), en vez de
 * bloques genéricos. Van adentro de `EstadoCarga`. Piezas reutilizables: solo formas.
 */
export function EsqueletoInicio() {
  return (
    <div className="space-y-3.5">
      <div className="flex items-end justify-between px-1 pt-1">
        <div className="space-y-2">
          <Esqueleto className="h-3.5 w-24" />
          <Esqueleto className="h-8 w-40" />
        </div>
        <Esqueleto className="h-8 w-28 rounded-full" />
      </div>
      <div data-esqueleto="semana" className="flex gap-1.5">
        {Array.from({ length: 7 }, (_, i) => (
          <Esqueleto key={i} className="h-[62px] flex-1 rounded-2xl" />
        ))}
      </div>
      <Esqueleto data-esqueleto="portada" className="h-[250px] rounded-[24px]" />
      <Esqueleto className="h-[72px] rounded-[20px]" />
      <Esqueleto className="mt-3 h-6 w-32" />
      <Esqueleto className="h-[120px] rounded-[20px]" />
    </div>
  )
}

export function EsqueletoEntrenar() {
  return (
    <div className="space-y-4">
      <Esqueleto className="h-11 rounded-full" />
      <Esqueleto className="h-[104px] rounded-[20px]" />
      <Esqueleto className="h-6 w-28" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Esqueleto key={i} className="size-[76px] shrink-0 rounded-full" />
        ))}
      </div>
      <Esqueleto className="h-6 w-40" />
      <div className="flex gap-2.5 overflow-hidden">
        {Array.from({ length: 3 }, (_, i) => (
          <Esqueleto key={i} className="h-[190px] w-[160px] shrink-0 rounded-[20px]" />
        ))}
      </div>
    </div>
  )
}

export function EsqueletoProgreso() {
  return (
    <div className="space-y-4">
      <Esqueleto className="h-[280px] rounded-[24px]" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Esqueleto key={i} className="h-[64px] rounded-2xl" />
        ))}
      </div>
      <Esqueleto className="h-[140px] rounded-[20px]" />
    </div>
  )
}

export function EsqueletoDetalle() {
  return (
    <div className="space-y-4 pt-[calc(env(safe-area-inset-top)+10px)]">
      <div className="flex justify-between">
        <Esqueleto className="size-11 rounded-full" />
        <Esqueleto className="h-7 w-32 rounded-full" />
      </div>
      <Esqueleto className="mt-6 h-11 w-48" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Esqueleto key={i} className="h-[58px] rounded-2xl" />
        ))}
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <Esqueleto key={i} className="h-[72px] rounded-[18px]" />
      ))}
    </div>
  )
}
