import { desdeFechaISO, type FechaISO } from '@/lib/fechas'

export interface EstadoCuota {
  vencida: boolean
  /** Días que quedan hasta el vencimiento (0 = vence hoy). */
  dias: number
  /** Cuánto del aro se llena: los días que quedan sobre un mes (0 a 1). */
  lleno: number
  texto: string
}

/** La pastilla de la cuota arriba de Inicio (F2): al día con los días que quedan, o vencida. */
export function estadoCuota(vence: FechaISO, hoy: Date): EstadoCuota {
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime()
  const dias = Math.round((desdeFechaISO(vence).getTime() - base) / 86_400_000)
  if (dias < 0) return { vencida: true, dias: 0, lleno: 0, texto: 'Cuota vencida' }
  const cuando = dias === 0 ? 'vence hoy' : dias === 1 ? 'queda 1 día' : `quedan ${dias} días`
  return { vencida: false, dias, lleno: Math.min(1, dias / 30), texto: `Cuota al día · ${cuando}` }
}
