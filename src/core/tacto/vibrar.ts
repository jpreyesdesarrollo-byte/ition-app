import { vibrar } from '@/lib/nativo'

/**
 * Las vibraciones de la app, con un mismo criterio en todas las pantallas (tacto de iPhone,
 * 23/12/2026). Pieza reutilizable: no sabe nada del gimnasio.
 * - seleccion: muy leve, al elegir algo (pestaña, día, zona, plan, pasar de ejercicio).
 * - confirmacion: algo salió bien (código correcto, plan elegido, serie hecha).
 * - error: algo no se pudo.
 * En la web no hacen nada.
 */
export type Tacto = 'seleccion' | 'confirmacion' | 'error'

const VIBRACION = { seleccion: 'suave', confirmacion: 'exito', error: 'error' } as const

export function tocar(t: Tacto): Promise<void> {
  return vibrar(VIBRACION[t])
}

const esTacto = (v: string | undefined): v is Tacto => v === 'seleccion' || v === 'confirmacion' || v === 'error'

/**
 * Un solo escucha para toda la app: lo que se toca adentro de un elemento con `data-tacto`
 * vibra con ese criterio. Así las pantallas solo marcan, sin repetir lógica. Devuelve cómo sacarlo.
 */
export function instalarTacto(raiz: Document = document): () => void {
  const alTocar = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tacto]')
    if (!el || el.matches(':disabled, [aria-disabled="true"]')) return
    const t = el.dataset.tacto
    if (esTacto(t)) void tocar(t)
  }
  raiz.addEventListener('click', alTocar, { capture: true })
  return () => raiz.removeEventListener('click', alTocar, { capture: true })
}
