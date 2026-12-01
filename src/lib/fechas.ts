import { conMayuscula, LOCALE } from './idioma'

/**
 * Fechas de calendario y sus formatos. Todo formato de fecha de la app sale
 * de acá, en español (`LOCALE`) y en el huso horario del dispositivo. Las
 * fechas «de calendario» se manejan como texto ISO (AAAA-MM-DD).
 */

export type FechaISO = string // AAAA-MM-DD

export function aFechaISO(fecha: Date): FechaISO {
  const a = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${a}-${m}-${d}`
}

/** Si el texto es una fecha de calendario real (no solo con forma AAAA-MM-DD). */
export function esFechaISO(texto: string): texto is FechaISO {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false
  return aFechaISO(desdeFechaISO(texto)) === texto
}

export function desdeFechaISO(iso: FechaISO): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export function sumarDias(fecha: Date, dias: number): Date {
  const r = new Date(fecha)
  r.setDate(r.getDate() + dias)
  return r
}

/** Día de la semana ISO: 1 = lunes … 7 = domingo. */
export function diaSemanaISO(fecha: Date): number {
  const d = fecha.getDay()
  return d === 0 ? 7 : d
}

// ── Formatos ──────────────────────────────────────────────────────────────

const formatos = new Map<string, Intl.DateTimeFormat>()
function formatear(fecha: Date, opciones: Intl.DateTimeFormatOptions): string {
  const clave = JSON.stringify(opciones)
  let f = formatos.get(clave)
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALE, opciones)
    formatos.set(clave, f)
  }
  return f.format(fecha)
}

const sinPunto = (t: string) => t.replace('.', '')

/** «lun», «lunes». */
export function nombreDia(fecha: Date, formato: 'short' | 'long' | 'narrow' = 'short'): string {
  return sinPunto(formatear(fecha, { weekday: formato }))
}

/** «Lun», para rótulos de días. */
export function nombreDiaCorto(fecha: Date): string {
  return conMayuscula(nombreDia(fecha, 'short'))
}

/** «16». */
export function numeroDia(fecha: Date): string {
  return formatear(fecha, { day: 'numeric' })
}

/** «lunes, 16 de noviembre». */
export function fechaLarga(fecha: Date): string {
  return formatear(fecha, { weekday: 'long', day: 'numeric', month: 'long' })
}

/** «Hoy» o «Lunes, 16 de noviembre»: nunca se presenta otro día como si fuera el de hoy. */
export function cuandoEs(fecha: FechaISO, hoy: FechaISO): string {
  return fecha === hoy ? 'Hoy' : conMayuscula(fechaLarga(desdeFechaISO(fecha)))
}

/** «16 de noviembre». */
export function fechaDiaMes(iso: FechaISO): string {
  return formatear(desdeFechaISO(iso), { day: 'numeric', month: 'long' })
}

/** «16 nov». */
export function fechaCorta(iso: FechaISO): string {
  return sinPunto(formatear(desdeFechaISO(iso), { day: 'numeric', month: 'short' }))
}

/** «16 de noviembre de 2026». */
export function fechaCompleta(iso: FechaISO): string {
  return formatear(desdeFechaISO(iso), { day: 'numeric', month: 'long', year: 'numeric' })
}

/** «Nov». */
export function mesCorto(iso: FechaISO): string {
  return sinPunto(formatear(desdeFechaISO(iso), { month: 'short' }))
}

/** «noviembre de 2026». */
export function mesLargo(iso: FechaISO): string {
  return formatear(desdeFechaISO(iso), { month: 'long', year: 'numeric' })
}

/** «Noviembre 2026», para encabezados de mes. */
export function mesYAnio(iso: FechaISO): string {
  const f = desdeFechaISO(iso)
  return `${conMayuscula(formatear(f, { month: 'long' }))} ${f.getFullYear()}`
}
