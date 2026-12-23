/** Mensajes del ingreso con código, en castellano, a partir de lo que responde Supabase Auth. */
export function textoErrorCodigo(error: { message?: string | undefined; status?: number | undefined; code?: string | undefined } | null, paso: 'pedir' | 'verificar'): string | null {
  if (!error) return null
  const m = (error.message ?? '').toLowerCase()
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || m.includes('security purposes') || m.includes('rate limit')) {
    return 'Ya te mandamos un código hace poco. Esperá un minuto y pedí otro.'
  }
  if (paso === 'verificar' && (error.code === 'otp_expired' || m.includes('expired') || m.includes('invalid'))) {
    return 'El código no es correcto o ya venció. Revisalo o pedí otro.'
  }
  if (error.code === 'signup_disabled' || m.includes('signups not allowed')) {
    return 'Por ahora no se pueden crear cuentas nuevas. Consultá en la recepción.'
  }
  if (m.includes('fetch') || m.includes('network')) return 'No hay conexión. Revisá internet y probá de nuevo.'
  return paso === 'pedir' ? 'No pudimos mandar el código. Probá de nuevo en un rato.' : 'No pudimos entrar con ese código. Probá de nuevo.'
}

/** El código: solo números, de 6 a 10 (Supabase permite configurarlo; ITION usa 6). */
export const limpiarCodigo = (texto: string) => texto.replace(/\D/g, '').slice(0, 10)
