import * as React from 'react'
import { BedDouble } from 'lucide-react'
import { descansoRestanteMs, type SesionActiva } from '@/domain/sesion-activa'

interface Props {
  sesion: SesionActiva
  /** «Próxima: Serie 2» o «Próxima: Remo con mancuerna · Serie 1». */
  proxima: string
  alAjustar: (segundos: number) => void
  alOmitir: () => void
  /** Se llama una vez cuando el tiempo llega a cero. */
  alTerminar: () => void
}

const RADIO = 34
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

export function textoTiempo(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/**
 * Descanso entre series. El tiempo sale siempre del momento de fin guardado
 * en la sesión, no de un contador: si el celular se bloquea o se cambia de
 * pantalla, al volver muestra lo que de verdad falta (o termina).
 */
export function TarjetaDescanso({ sesion, proxima, alAjustar, alOmitir, alTerminar }: Props) {
  const [ahora, setAhora] = React.useState(() => Date.now())
  const enPausa = sesion.pausada
  const terminaEn = sesion.descanso?.terminaEn ?? null

  React.useEffect(() => {
    if (enPausa) return
    const tic = () => setAhora(Date.now())
    tic()
    const id = window.setInterval(tic, 250)
    document.addEventListener('visibilitychange', tic)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tic)
    }
  }, [enPausa, terminaEn])

  const restante = descansoRestanteMs(sesion, new Date(ahora))
  const duracion = Math.max(1, (sesion.descanso?.duracionSegundos ?? 1) * 1000)
  const fraccion = Math.min(1, restante / duracion)

  const termino = React.useRef(false)
  React.useEffect(() => {
    termino.current = false
  }, [terminaEn])
  React.useEffect(() => {
    if (enPausa || restante > 0 || termino.current) return
    termino.current = true
    try {
      navigator.vibrate?.([120, 80, 120])
    } catch {
      // Sin vibración: no pasa nada.
    }
    alTerminar()
  }, [restante, enPausa, alTerminar])

  return (
    <section aria-label="Descanso" className="flex items-center gap-3.5 rounded-[18px] bg-tarjeta p-3">
      <div
        role="timer"
        aria-live="off"
        aria-label={`Quedan ${textoTiempo(restante)} de descanso${enPausa ? ', en pausa' : ''}`}
        className="relative size-[84px] shrink-0"
      >
        <svg viewBox="0 0 84 84" className="size-full -rotate-90" aria-hidden>
          <circle cx="42" cy="42" r={RADIO} fill="none" strokeWidth="7" className="stroke-tarjeta-fuerte" />
          <circle
            cx="42"
            cy="42"
            r={RADIO}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={CIRCUNFERENCIA}
            strokeDashoffset={CIRCUNFERENCIA * (1 - fraccion)}
            className="stroke-activo transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[19px] font-semibold tabular-nums">{textoTiempo(restante)}</span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[16px] font-semibold">
          <BedDouble aria-hidden className="size-[18px]" strokeWidth={1.9} />
          Descanso
        </p>
        <p className="mt-0.5 truncate text-[13.5px] text-tinta-suave">{enPausa ? 'En pausa' : proxima}</p>
        <div className="mt-2 flex gap-1.5">
          <BotonChico etiqueta="Restar 15 segundos al descanso" disabled={enPausa} onClick={() => alAjustar(-15)}>
            −15 s
          </BotonChico>
          <BotonChico etiqueta="Sumar 15 segundos al descanso" disabled={enPausa} onClick={() => alAjustar(15)}>
            +15 s
          </BotonChico>
        </div>
      </div>

      <button
        type="button"
        onClick={alOmitir}
        disabled={enPausa}
        className="h-11 shrink-0 rounded-full border border-linea-fuerte px-5 text-[15px] font-medium disabled:opacity-40"
      >
        Omitir
      </button>
    </section>
  )
}

function BotonChico({ etiqueta, disabled, onClick, children }: { etiqueta: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className="h-8 rounded-full bg-tarjeta-fuerte px-3 text-[12.5px] font-medium tabular-nums disabled:opacity-40"
    >
      {children}
    </button>
  )
}
