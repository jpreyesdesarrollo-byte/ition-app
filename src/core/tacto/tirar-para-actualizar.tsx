import * as React from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { tocar } from './vibrar'

const UMBRAL = 64
const MAXIMO = 80
const RESISTENCIA = 0.5

/**
 * Tirar hacia abajo para actualizar (tacto de iPhone, 23/12/2026), solo desde arriba de todo.
 * El contenido baja con resistencia; al pasar el umbral vibra una vez, y al soltar actualiza
 * mostrando el indicador hasta que termina. Pieza reutilizable.
 */
export function TirarParaActualizar({ alActualizar, children }: { alActualizar: () => Promise<unknown>; children: React.ReactNode }) {
  const inicio = React.useRef<number | null>(null)
  const avisado = React.useRef(false)
  const [tirado, setTirado] = React.useState(0)
  const [actualizando, setActualizando] = React.useState(false)
  const [tirando, setTirando] = React.useState(false)

  const alEmpezar = (e: React.TouchEvent) => {
    if (actualizando || window.scrollY > 0) return
    inicio.current = e.touches[0]?.clientY ?? null
    avisado.current = false
    setTirando(true)
  }
  const alMover = (e: React.TouchEvent) => {
    if (inicio.current === null) return
    const delta = (e.touches[0]?.clientY ?? inicio.current) - inicio.current
    const nuevo = Math.max(0, Math.min(MAXIMO, delta * RESISTENCIA))
    if (nuevo >= UMBRAL && !avisado.current) {
      avisado.current = true
      void tocar('seleccion')
    }
    setTirado(nuevo)
  }
  const alSoltar = async () => {
    if (inicio.current === null) return
    inicio.current = null
    setTirando(false)
    const alcanzo = avisado.current
    setTirado(0)
    if (!alcanzo) return
    setActualizando(true)
    try {
      await alActualizar()
    } finally {
      setActualizando(false)
    }
  }

  const visible = actualizando ? UMBRAL : tirado
  return (
    <div onTouchStart={alEmpezar} onTouchMove={alMover} onTouchEnd={() => void alSoltar()} onTouchCancel={() => void alSoltar()}>
      <div aria-hidden={!actualizando} className="flex justify-center overflow-hidden" style={{ height: visible, transition: tirando ? undefined : 'height 220ms ease-out' }}>
        <LoaderCircle
          aria-label={actualizando ? 'Actualizando' : undefined}
          className={cn('mt-4 size-6 text-marca', actualizando && 'animate-spin')}
          strokeWidth={2}
          style={actualizando ? undefined : { opacity: Math.min(1, tirado / UMBRAL), rotate: `${tirado * 4}deg` }}
        />
      </div>
      {children}
    </div>
  )
}
