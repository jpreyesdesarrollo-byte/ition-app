import * as React from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

/**
 * El gesto de volver deslizando desde el borde (tacto de iPhone, 23/12/2026). Lo prende la vista
 * nativa (`ios/App/App/VistaTacto.swift`); desde acá solo se apaga donde salir sin querer haría
 * daño (mientras entrena, en el ingreso). En la web no hace nada. Pieza reutilizable.
 */
const GestoVolver = registerPlugin<{ permitir(o: { activo: boolean }): Promise<void> }>('GestoVolver')

export async function permitirGestoVolver(activo: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    await GestoVolver.permitir({ activo })
  } catch {
    // Una versión vieja de la app sin el complemento: sigue igual.
  }
}

/** Apaga el gesto mientras la pantalla está abierta y lo vuelve a prender al salir. */
export function useSinGestoVolver(): void {
  React.useEffect(() => {
    void permitirGestoVolver(false)
    return () => void permitirGestoVolver(true)
  }, [])
}
