import * as React from 'react'
import {
  Activity,
  Dumbbell,
  Flame,
  Footprints,
  PersonStanding,
  Repeat,
  Ship,
  Snowflake,
  StretchHorizontal,
  Timer,
  Volleyball,
  Weight,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { MovimientoBiblioteca, TipoBloque, TipoMovimiento } from '@/domain/hibrido/modelos'

/** Íconos de línea coherentes (Lucide), uno por movimiento o tipo. */
const POR_MOVIMIENTO: Record<string, LucideIcon> = {
  'hx-carrera': Footprints,
  'hx-trote-suave': Footprints,
  'hx-caminata': PersonStanding,
  'hx-skierg': Snowflake,
  'hx-sled-push': Weight,
  'hx-sled-pull': Weight,
  'hx-burpee-broad-jump': Zap,
  'hx-remo': Ship,
  'hx-farmers-carry': Dumbbell,
  'hx-sandbag-lunges': Dumbbell,
  'hx-wall-balls': Volleyball,
  'hx-movilidad': StretchHorizontal,
}

const POR_TIPO: Record<TipoMovimiento, LucideIcon> = {
  carrera: Footprints,
  ergometro: Activity,
  estacion: Weight,
  fuerza: Dumbbell,
  movilidad: StretchHorizontal,
}

function iconoMovimiento(id: string, tipo?: MovimientoBiblioteca['tipo']): LucideIcon {
  return POR_MOVIMIENTO[id] ?? (tipo ? POR_TIPO[tipo] : Dumbbell)
}

/** Ícono de un movimiento (por id; si no tiene uno propio, por su tipo). */
export function IconoMovimiento({ id, tipo, className, strokeWidth = 1.7 }: { id: string; tipo?: MovimientoBiblioteca['tipo'] | undefined; className?: string; strokeWidth?: number }) {
  return React.createElement(iconoMovimiento(id, tipo), { 'aria-hidden': true, className, strokeWidth })
}

export function IconoBloque({ tipo, className, strokeWidth = 1.7 }: { tipo: TipoBloque; className?: string; strokeWidth?: number }) {
  return React.createElement(ICONO_BLOQUE[tipo], { 'aria-hidden': true, className, strokeWidth })
}

export const ICONO_BLOQUE: Record<TipoBloque, LucideIcon> = {
  warmup: Footprints,
  strength: Dumbbell,
  circuit: Repeat,
  intervals: Timer,
  endurance: Activity,
  for_time: Flame,
  amrap: Repeat,
  cooldown: PersonStanding,
}

export { Timer as IconoDescanso }
