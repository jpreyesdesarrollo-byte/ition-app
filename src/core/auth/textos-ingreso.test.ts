import { limpiarCodigo, textoErrorCodigo } from './textos-ingreso'

describe('textos del ingreso con código', () => {
  it('pedir muchos códigos seguidos', () => {
    expect(textoErrorCodigo({ status: 429, message: 'For security purposes, you can only request this after 52 seconds.' }, 'pedir')).toMatch(/Esperá un minuto/)
  })
  it('código vencido o equivocado', () => {
    expect(textoErrorCodigo({ code: 'otp_expired', message: 'Token has expired or is invalid' }, 'verificar')).toMatch(/no es correcto o ya venció/)
  })
  it('sin conexión', () => {
    expect(textoErrorCodigo({ message: 'Failed to fetch' }, 'pedir')).toMatch(/No hay conexión/)
  })
  it('sin error, nada', () => {
    expect(textoErrorCodigo(null, 'pedir')).toBeNull()
  })
  it('el código queda en números', () => {
    expect(limpiarCodigo(' 12 34-56 ')).toBe('123456')
  })
})
