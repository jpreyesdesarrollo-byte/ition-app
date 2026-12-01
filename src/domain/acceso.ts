/**
 * Acceso al club con QR. El QR del socio cambia cada 30 segundos (ventana) y
 * el panel lo valida con `validar_acceso`: formato `ITION1.<credencial>.<ventana>.<firma>`.
 * En la app real la firma la da la base (`mi_qr()`); en la demostración va
 * marcada «DEMO» para que nunca pase por un código válido.
 */

export const SEGUNDOS_POR_VENTANA = 30

export interface VentanaQr {
  ventana: number
  segundosRestantes: number
}

/** Ventana de 30 s en la que cae el instante y cuántos segundos le quedan (30 a 1). */
export function ventanaQr(instanteMs: number): VentanaQr {
  const largo = SEGUNDOS_POR_VENTANA * 1000
  const ventana = Math.floor(instanteMs / largo)
  const transcurrido = instanteMs - ventana * largo
  return { ventana, segundosRestantes: Math.ceil((largo - transcurrido) / 1000) }
}

/** Código de demostración con el formato del panel y la firma «DEMO». */
export function codigoQrDemo(credencial: string, ventana: number): string {
  return `ITION1.${credencial}.${ventana}.DEMO`
}
