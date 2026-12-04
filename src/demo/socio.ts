import { escenarioDemo } from './escenario'

/**
 * DATOS DE DEMOSTRACIÓN del socio: ficticios. En la app real llegan de la
 * base del gimnasio con `mi_app()` (plan, entrenador y número de socio).
 */
export const SOCIO_DEMO = {
  numero: '0173',
  plan: 'Libre mensual',
  entrenador: 'Diego',
} as const

/**
 * DATOS DE DEMOSTRACIÓN: hasta cuándo está paga la cuota. Al día, vence en
 * 16 días; con `?escenario=cuota-vencida`, venció hace 12. En la app real
 * sale de `mi_app().plan` (vencimiento de la suscripción).
 */
export function cuotaDemo(hoy: Date, vencida: boolean): string {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + (vencida ? -12 : 16))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** La cuota del socio de demostración según el escenario elegido. */
export function cuotaDeLaDemo(hoy: Date): string {
  return cuotaDemo(hoy, escenarioDemo() === 'cuota-vencida')
}
