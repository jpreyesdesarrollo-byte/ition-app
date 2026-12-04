/**
 * Solo en modo demostración: qué socio se muestra.
 * - normal: el socio con la rutina de su profe.
 * - nuevo: recién empezado, sin historial (estados vacíos).
 * - sin-rutina: sin profe ni rutina, para probar los planes precargados.
 * - dias-fijos: el mismo socio con la rutina del profe en días fijos (lunes, miércoles y viernes).
 * - cuota-vencida: el socio de siempre con la cuota vencida.
 * Se elige con `?escenario=` al abrir la app o desde el Perfil de demostración.
 */
export type EscenarioDemo = 'normal' | 'nuevo' | 'sin-rutina' | 'dias-fijos' | 'cuota-vencida'

const CLAVE = 'ition.demo.escenario'
const valido = (v: string | null): v is EscenarioDemo => v === 'normal' || v === 'nuevo' || v === 'sin-rutina' || v === 'dias-fijos' || v === 'cuota-vencida'

export function escenarioDemo(): EscenarioDemo {
  try {
    const param = new URLSearchParams(window.location.search).get('escenario')
    if (valido(param)) return param
    const guardado = window.localStorage.getItem(CLAVE)
    return valido(guardado) ? guardado : 'normal'
  } catch {
    return 'normal'
  }
}

/** Cambia de socio de demostración y vuelve a abrir la app en Inicio. */
export function cambiarEscenario(escenario: EscenarioDemo, irA: () => void = () => window.location.reload()) {
  try {
    if (escenario === 'normal') window.localStorage.removeItem(CLAVE)
    else window.localStorage.setItem(CLAVE, escenario)
  } catch {
    /* sin almacenamiento: queda el de siempre */
  }
  irA()
}
