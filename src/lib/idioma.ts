/**
 * Configuración regional de la app. La interfaz está en español: fechas y
 * números se formatean siempre con esta configuración, no con la del
 * navegador, para que no aparezcan días o meses en otro idioma. El huso
 * horario sigue siendo el del dispositivo (Intl lo toma solo).
 */
export const LOCALE = 'es-UY'

/** «lunes» → «Lunes». */
export function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
