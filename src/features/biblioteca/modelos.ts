/**
 * Bibliotecas de la app del socio (0031 del panel): las zonas y el equipo de
 * cada rutina los calcula la base; la app los usa para filtrar.
 */
export type Zona = 'piernas' | 'gluteos' | 'pecho' | 'espalda' | 'hombros' | 'brazos' | 'core' | 'cardio' | 'movilidad'
export type Equipo = 'sala' | 'mancuernas' | 'sin_equipo'

export const ZONAS: readonly { id: Zona; texto: string }[] = [
  { id: 'piernas', texto: 'Piernas' },
  { id: 'gluteos', texto: 'Glúteos' },
  { id: 'pecho', texto: 'Pecho' },
  { id: 'espalda', texto: 'Espalda' },
  { id: 'hombros', texto: 'Hombros' },
  { id: 'brazos', texto: 'Brazos' },
  { id: 'core', texto: 'Core' },
  { id: 'cardio', texto: 'Cardio' },
  { id: 'movilidad', texto: 'Movilidad' },
]

export const EQUIPOS: readonly { id: Equipo; texto: string; detalle: string }[] = [
  { id: 'sala', texto: 'Sala completa', detalle: 'Máquinas, barras y mancuernas' },
  { id: 'mancuernas', texto: 'Solo mancuernas', detalle: 'Para cuando la sala está llena' },
  { id: 'sin_equipo', texto: 'Sin equipo', detalle: 'Con tu peso, en cualquier lado' },
]

export const TIEMPOS = [20, 30, 45, 60] as const

export const textoZona = (z: string) => ZONAS.find((x) => x.id === z)?.texto ?? (z === 'cuerpo_completo' ? 'Cuerpo completo' : z)
export const textoEquipo = (e: string) => EQUIPOS.find((x) => x.id === e)?.texto ?? e
export const esZona = (z: string): z is Zona => ZONAS.some((x) => x.id === z)
export const esEquipo = (e: string): e is Equipo => EQUIPOS.some((x) => x.id === e)

/** Un ejercicio de la biblioteca del club, como lo entrega mi_app() → ejercicios. */
export interface EjercicioBiblioteca {
  id: string
  nombre: string
  grupo: string
  secundarios: string | null
  /** El de la base: barra, mancuernas, maquina, polea, peso_corporal, kettlebell, banda u otro. */
  equipo: string
  nivel: string
  tecnica: string | null
  cuidado: string | null
  /** Clave de la foto y el video de la biblioteca de AutomatIA. */
  media: string | null
  /** Link a un video propio del club (YouTube o Vimeo). */
  video: string | null
}

/** El equipo de un ejercicio en los tres grupos de los filtros. */
export function equipoDeEjercicio(equipo: string): Equipo {
  if (['barra', 'maquina', 'polea'].includes(equipo)) return 'sala'
  if (['mancuernas', 'kettlebell'].includes(equipo)) return 'mancuernas'
  return 'sin_equipo'
}

const EQUIPO_TXT: Record<string, string> = {
  barra: 'Barra', mancuernas: 'Mancuernas', maquina: 'Máquina', polea: 'Polea', peso_corporal: 'Peso corporal',
  kettlebell: 'Kettlebell', banda: 'Banda', otro: 'Otro',
}
export const textoEquipoEjercicio = (e: string) => EQUIPO_TXT[e] ?? e
const NIVEL_TXT: Record<string, string> = { inicial: 'Inicial', intermedio: 'Intermedio', avanzado: 'Avanzado' }
export const textoNivel = (n: string) => NIVEL_TXT[n] ?? n
