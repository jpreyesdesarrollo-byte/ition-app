/**
 * Ruta a un archivo de `public/` que respeta la base con la que se publicó
 * la app (en la raíz del dominio o dentro de otra dirección).
 */
export function recurso(ruta: string): string {
  return `${import.meta.env.BASE_URL}${ruta.replace(/^\//, '')}`
}
