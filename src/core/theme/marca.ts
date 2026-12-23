import { recurso } from '@/lib/recursos'
/**
 * Datos de marca del producto. Los colores viven en estilos.css; acá va lo
 * que la interfaz necesita como texto. Para reutilizar la base con otra
 * marca se cambian este archivo y el bloque :root de estilos.css.
 */
export const MARCA = {
  nombre: 'ITION',
  nombreCompleto: 'ITION Fitness Club',
  colorTema: '#ffffff',
  /** Foto genérica para cuando una rutina todavía no tiene la suya. */
  fotoRespaldo: recurso('/media/respaldo.webp'),
  /** Foto de fondo del ingreso (G1): la de tren superior de la biblioteca, desenfocada. */
  fotoIngreso: { src: recurso('/images/training/upper-body-female-720.webp'), encuadre: '50% 40%' },
} as const
