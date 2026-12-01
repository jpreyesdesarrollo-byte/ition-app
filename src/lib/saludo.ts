/** Saludo según la hora local del dispositivo. */
export function saludoSegunHora(fecha: Date): string {
  const h = fecha.getHours()
  if (h >= 5 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? ''
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : '')).toUpperCase()
}
