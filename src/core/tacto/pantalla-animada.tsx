import type * as React from 'react'
import { useNavigationType } from 'react-router'
import { tipoDeEntrada } from './entrada'

const CLASE = {
  adelante: 'animate-entrar-adelante',
  atras: 'animate-entrar-atras',
  fundido: 'animate-entrar-fundido',
  ninguna: '',
} as const

const movimientoReducido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Envuelve una pantalla y la hace entrar según cómo se llegó (`tipoDeEntrada`). Cambiar `clave`
 * vuelve a montar el contenido, así cada pantalla anima al llegar. Se mueve con `left` (no con
 * transform) para no romper los `position: fixed` de adentro.
 */
export function PantallaAnimada({ clave, aPestana, children }: { clave: string; aPestana: boolean; children: React.ReactNode }) {
  const navegacion = useNavigationType()
  const entrada = tipoDeEntrada({ navegacion, aPestana, reducido: movimientoReducido() })
  return (
    <div key={clave} data-entrada={entrada} className={CLASE[entrada] ? `relative ${CLASE[entrada]}` : undefined}>
      {children}
    </div>
  )
}
