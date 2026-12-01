import {
  cuandoEs,
  esFechaISO,
  fechaCompleta,
  fechaCorta,
  fechaDiaMes,
  fechaLarga,
  mesCorto,
  mesLargo,
  nombreDia,
  nombreDiaCorto,
  numeroDia,
} from './fechas'

/*
 * Los formatos salen siempre en español, sin depender del idioma del
 * navegador ni del sistema donde corren las pruebas.
 */
describe('formatos de fecha', () => {
  const lunes = new Date(2026, 10, 16)

  it('días de la semana en español', () => {
    expect(nombreDia(lunes)).toBe('lun')
    expect(nombreDia(lunes, 'long')).toBe('lunes')
    expect(nombreDiaCorto(new Date(2026, 10, 21))).toBe('Sáb')
    expect(numeroDia(lunes)).toBe('16')
  })

  it('fechas y meses en español', () => {
    expect(fechaLarga(lunes)).toBe('lunes, 16 de noviembre')
    expect(fechaDiaMes('2026-11-16')).toBe('16 de noviembre')
    expect(fechaCorta('2026-11-16')).toBe('16 nov')
    expect(fechaCompleta('2026-11-16')).toBe('16 de noviembre de 2026')
    expect(mesCorto('2026-05-01')).toMatch(/^may$/i)
    expect(mesLargo('2026-05-01')).toBe('mayo de 2026')
  })

  it('«Hoy» solo para el día de hoy', () => {
    expect(cuandoEs('2026-11-16', '2026-11-16')).toBe('Hoy')
    expect(cuandoEs('2026-11-20', '2026-11-16')).toBe('Viernes, 20 de noviembre')
  })

  it('reconoce solo fechas de calendario reales', () => {
    expect(esFechaISO('2026-11-16')).toBe(true)
    expect(esFechaISO('2028-02-29')).toBe(true)
    expect(esFechaISO('2026-02-29')).toBe(false)
    expect(esFechaISO('2026-13-01')).toBe(false)
    expect(esFechaISO('16/11/2026')).toBe(false)
    expect(esFechaISO('')).toBe(false)
  })
})
