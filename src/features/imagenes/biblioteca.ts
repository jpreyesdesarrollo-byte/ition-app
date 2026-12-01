import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { EJERCICIOS_CON_VIDEO } from './ejercicios-con-video'
import { recurso } from '@/lib/recursos'

/**
 * Biblioteca de fotografías de entrenamiento: un solo lugar donde cada foto
 * queda asociada a su categoría (portadas de rutinas) o a su ejercicio
 * (demostración de técnica) y a su variante. Los componentes nunca nombran
 * archivos: piden una categoría o un ejercicio y reciben la foto que corresponde.
 *
 * Portadas y ejercicios van separados: una portada de rutina nunca se usa
 * como demostración de un ejercicio. Los videos (Higgsfield) se asocian a
 * ejercicios, no a categorías.
 *
 * Las fotos viven en public/images/training/ en dos tamaños (completo y
 * 720 px de ancho). El navegador baja solo el tamaño que necesita y solo la
 * variante que se muestra.
 */

/** Preferencia visual de la persona. Nunca se deduce del nombre, la foto ni el sexo registrado. */
export type VarianteFoto = 'femenina' | 'masculina' | 'neutra'

export const VARIANTES: readonly VarianteFoto[] = ['femenina', 'masculina', 'neutra']

export interface FotoEntrenamiento {
  /** Archivo completo. */
  src: string
  /** Versiones por ancho, para srcset. */
  tamanos: { src: string; ancho: number }[]
  ancho: number
  alto: number
  /** Encuadre (object-position) cuando el espacio recorta la foto. */
  encuadre: string
  descripcion: string
  /** Video de demostración, cuando exista. La pantalla habilita «reproducir» solo si está. */
  video?: VideoEjercicio | null
}

export interface VideoEjercicio {
  src: string
  poster?: string
  /** Velocidad de reproducción (1 = normal). Para videos cuya referencia iba rápida. */
  velocidad?: number
}

interface EntradaCategoria {
  /** Variante que se usa cuando falta la preferida. */
  predeterminada: VarianteFoto
  variantes: Partial<Record<VarianteFoto, FotoEntrenamiento>>
}

/** Un ejercicio puede tener un video propio, que vale para cualquier variante de foto. */
interface EntradaEjercicio extends EntradaCategoria {
  video?: VideoEjercicio
}

const RUTA = recurso('/images/training')

/** Medida del archivo completo. */
interface Medida {
  ancho: number
  alto: number
}

const VERTICAL: Medida = { ancho: 1122, alto: 1402 }
/** Portadas masculinas oficiales (15/11): horizontales, casi 16:9. */
const PANORAMICA: Medida = { ancho: 1672, alto: 941 }

/**
 * Todas las fotos se exportan igual: WebP en tamaño completo y en 720 px de
 * ancho. Cada foto lleva su propio encuadre: las variantes de una categoría
 * pueden tener proporciones distintas y se recortan centradas en la persona.
 */
function foto(nombre: string, descripcion: string, encuadre: string, medida: Medida = VERTICAL): FotoEntrenamiento {
  return {
    src: `${RUTA}/${nombre}.webp`,
    tamanos: [
      { src: `${RUTA}/${nombre}-720.webp`, ancho: 720 },
      { src: `${RUTA}/${nombre}.webp`, ancho: medida.ancho },
    ],
    ancho: medida.ancho,
    alto: medida.alto,
    encuadre,
    descripcion,
  }
}

/** Portadas de rutina por categoría. */
export const BIBLIOTECA: Record<CategoriaEntrenamiento, EntradaCategoria> = {
  'fuerza-tren-superior': {
    // No hay foto neutra todavía: la preferencia «neutra» usa la predeterminada.
    predeterminada: 'femenina',
    variantes: {
      femenina: foto('upper-body-female', 'Mujer haciendo press de banca con barra', '50% 40%', { ancho: 1448, alto: 1086 }),
      masculina: foto('upper-body-male', 'Hombre haciendo press inclinado con mancuernas', '56% 20%', PANORAMICA),
    },
  },
  'fuerza-tren-inferior': {
    predeterminada: 'femenina',
    variantes: {
      femenina: foto('lower-body-female', 'Mujer haciendo una estocada con mancuernas en el gimnasio', '50% 18%'),
      masculina: foto('lower-body-male', 'Hombre haciendo una sentadilla con barra', '52% 30%', { ancho: 1671, alto: 941 }),
    },
  },
  'fuerza-cuerpo-completo': {
    // Por ahora solo la variante masculina: con otra preferencia se usa esta.
    predeterminada: 'masculina',
    variantes: {
      masculina: foto('full-body-male', 'Hombre entrenando con cuerdas de batalla', '40% 10%', PANORAMICA),
    },
  },
  movilidad: {
    predeterminada: 'femenina',
    variantes: {
      femenina: foto('mobility-female', 'Mujer haciendo un ejercicio de movilidad con rotación de tronco', '50% 66%'),
      masculina: foto('mobility-male', 'Hombre haciendo una estocada con rotación torácica', '46% 0%', PANORAMICA),
    },
  },
}

/**
 * La foto de una categoría según la preferencia. Si falta esa variante, la
 * predeterminada de la categoría. Si la categoría no tiene fotos, null: el
 * componente usa la foto propia de la rutina.
 */
export function fotoDeCategoria(
  categoria: CategoriaEntrenamiento | null | undefined,
  preferencia: VarianteFoto,
): FotoEntrenamiento | null {
  if (!categoria) return null
  const entrada = BIBLIOTECA[categoria]
  if (!entrada) return null
  return entrada.variantes[preferencia] ?? entrada.variantes[entrada.predeterminada] ?? null
}

/**
 * Fotos (y, más adelante, videos) de cada ejercicio, por clave. Un
 * ejercicio la usa solo si su `claveFoto` coincide: así nunca se muestra la
 * foto de otro ejercicio como si fuera la demostración correcta. Los que no
 * tienen muestran el recurso provisorio «Foto pendiente».
 *
 * Para sumar un video: agregar `video: video('clave')` a la entrada del
 * ejercicio. Vale para cualquier variante de foto y la pantalla de
 * entrenamiento lo habilita sola.
 */
const FOTOS_DE_EJERCICIO: Partial<Record<string, EntradaEjercicio>> = {
  // Cada foto muestra exactamente ese ejercicio. Las femeninas son las mismas
  // que la portada de su categoría; las masculinas, fotos propias del ejercicio.
  'press-banca': {
    predeterminada: 'femenina',
    variantes: {
      femenina: BIBLIOTECA['fuerza-tren-superior'].variantes.femenina!,
      masculina: foto('bench-press-male', 'Hombre haciendo press de banca con barra', '50% 40%', { ancho: 1364, alto: 1023 }),
    },
    // La referencia del movimiento iba a una repetición cada 1,5 s.
    video: video('press-banca', 0.6),
  },
  ...conVideo('elevaciones-laterales', 'Hombre haciendo elevaciones laterales con mancuernas'),
  ...conVideo('remo-mancuerna', 'Hombre haciendo remo con mancuerna apoyado en un banco'),
  ...conVideo('jalon-pecho', 'Hombre haciendo jalón al pecho en polea alta'),
  ...conVideo('curl-biceps', 'Hombre haciendo curl de bíceps con mancuernas'),
  ...conVideo('sentadilla-goblet', 'Hombre haciendo sentadilla goblet con una mancuerna'),
  ...conVideo('peso-muerto-rumano', 'Hombre haciendo peso muerto rumano con mancuernas'),
  ...conVideo('zancadas', 'Hombre haciendo zancadas'),
  ...conVideo('puente-gluteos', 'Hombre haciendo puente de glúteos en una colchoneta'),
  ...conVideo('plancha-frontal', 'Hombre haciendo plancha frontal sobre los antebrazos'),
  // La referencia del press militar también iba rápida.
  ...conVideo('press-militar', 'Hombre haciendo press militar en máquina', 0.6),
  ...conVideo('flexiones', 'Hombre haciendo flexiones de brazos'),
  // Tandas del 26/11: ejercicios de la biblioteca que todavía no están en una rutina.
  ...Object.assign({}, ...EJERCICIOS_CON_VIDEO.map((e) => conVideo(e.clave, e.descripcion))),
  'estocada-mancuernas': {
    predeterminada: 'femenina',
    variantes: {
      femenina: BIBLIOTECA['fuerza-tren-inferior'].variantes.femenina!,
      masculina: foto('dumbbell-lunge-male', 'Hombre haciendo una estocada con mancuernas en el gimnasio', '50% 18%'),
    },
  },
  'rotacion-toracica': {
    predeterminada: 'femenina',
    variantes: {
      femenina: BIBLIOTECA.movilidad.variantes.femenina!,
      masculina: foto('thoracic-rotation-male', 'Hombre haciendo un ejercicio de movilidad con rotación de tronco', '50% 66%'),
    },
  },
}

export function fotoDeEjercicio(claveFoto: string | null | undefined, preferencia: VarianteFoto): FotoEntrenamiento | null {
  if (!claveFoto) return null
  const entrada = FOTOS_DE_EJERCICIO[claveFoto]
  if (!entrada) return null
  const elegida = entrada.variantes[preferencia] ?? entrada.variantes[entrada.predeterminada] ?? null
  if (!elegida || !entrada.video || elegida.video) return elegida
  return { ...elegida, video: entrada.video }
}

/** Videos de demostración (Higgsfield, 854 × 480): public/videos/training/<clave>.mp4. */
function video(clave: string, velocidad?: number): VideoEjercicio {
  return {
    src: recurso(`/videos/training/${clave}.mp4`),
    poster: `${RUTA}/${clave}-video.webp`,
    ...(velocidad ? { velocidad } : {}),
  }
}

/** Ejercicio que por ahora solo tiene video: la foto es un cuadro del mismo video. */
function conVideo(clave: string, descripcion: string, velocidad?: number): Record<string, EntradaEjercicio> {
  return {
    [clave]: {
      predeterminada: 'masculina',
      variantes: { masculina: foto(`${clave}-video`, descripcion, '50% 45%', { ancho: 854, alto: 480 }) },
      video: video(clave, velocidad),
    },
  }
}
