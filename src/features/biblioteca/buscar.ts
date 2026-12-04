import { equipoDeEjercicio, type EjercicioBiblioteca, type Equipo, type Zona } from './modelos'

/** Minúsculas, sin tildes y con espacios simples. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Palabras que la gente usa y el grupo de la biblioteca que buscan. */
const SINONIMOS: [RegExp, Zona][] = [
  [/^(biceps|triceps)$/, 'brazos'],
  [/^(cola|gluteo|gluteos)$/, 'gluteos'],
  [/^(abdominales|abdominal|abdomen|abs)$/, 'core'],
  [/^(cuadriceps|isquios|femorales|pantorrillas|gemelos)$/, 'piernas'],
  [/^(dorsales|dorsal)$/, 'espalda'],
  [/^(pectorales|pectoral)$/, 'pecho'],
]

export interface FiltroEjercicios {
  zona?: Zona
  equipo?: Equipo
  nivel?: string
  conVideo?: boolean
}

/**
 * Busca en el nombre, el grupo y los músculos secundarios. Cada palabra tiene
 * que aparecer; una palabra que es sinónimo de un grupo también encuentra los
 * ejercicios de ese grupo. Sin texto, todos (con los filtros).
 */
export function buscarEjercicios(lista: readonly EjercicioBiblioteca[], texto: string, f: FiltroEjercicios): EjercicioBiblioteca[] {
  const palabras = normalizar(texto).split(' ').filter(Boolean)
  return lista.filter((e) => {
    if (f.zona && e.grupo !== f.zona) return false
    if (f.equipo && equipoDeEjercicio(e.equipo) !== f.equipo) return false
    if (f.nivel && e.nivel !== f.nivel) return false
    if (f.conVideo && !e.media && !e.video) return false
    const donde = normalizar(`${e.nombre} ${e.grupo} ${e.secundarios ?? ''}`)
    return palabras.every((p) => donde.includes(p) || SINONIMOS.some(([re, z]) => re.test(p) && e.grupo === z))
  })
}

/** La técnica partida en pasos: cada oración (o cada parte separada por «;»), en mayúscula y con punto. */
export function pasosDeTecnica(tecnica: string | null): string[] {
  if (!tecnica?.trim()) return []
  return tecnica
    .split(/(?<=\.)\s+|;\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .map((p) => (/[.!?]$/.test(p) ? p : `${p}.`))
}
