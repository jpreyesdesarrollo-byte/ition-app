import type { Id } from '../modelos'
import { ESTACIONES_EN_ORDEN, MOVIMIENTOS_HIBRIDOS, movimientoPorId } from './movimientos'
import {
  ESQUEMA_PLAN,
  type Bloque,
  type Modalidad,
  type MovimientoBiblioteca,
  type ObjetivoPaso,
  type PasoBloque,
  type SesionPlanificada,
  type TipoBloque,
} from './modelos'

/**
 * Reglas de la sesión planificada: armarla, editarla sin perder el orden,
 * validarla y estimar su duración. Todo es puro: el constructor del
 * entrenador solo llama a estas funciones y guarda el resultado.
 */

export const ETIQUETA_TIPO_BLOQUE: Record<TipoBloque, string> = {
  warmup: 'Calentamiento',
  strength: 'Fuerza',
  circuit: 'Circuito',
  intervals: 'Intervalos',
  endurance: 'Resistencia',
  for_time: 'Por tiempo',
  amrap: 'AMRAP',
  cooldown: 'Vuelta a la calma',
}

export const ETIQUETA_MODALIDAD: Record<Modalidad, string> = {
  strength: 'Tradicional',
  hybrid: 'Híbrida',
  mixed: 'Combinada',
}

// ── Crear ────────────────────────────────────────────────────────────────

export function nuevoPlan(p: { id: Id; entrenadorId: Id; modalidad: Modalidad; ahora: Date; esPlantilla?: boolean }): SesionPlanificada {
  const ahora = p.ahora.toISOString()
  return {
    id: p.id,
    esquema: ESQUEMA_PLAN,
    entrenadorId: p.entrenadorId,
    esPlantilla: p.esPlantilla ?? false,
    titulo: '',
    subtitulo: null,
    modalidad: p.modalidad,
    foco: null,
    nivel: null,
    instrucciones: null,
    bloques: [],
    estado: 'borrador',
    plantillaOrigenId: null,
    configuracionCarrera: null,
    creadaEn: ahora,
    actualizadaEn: ahora,
    version: 1,
  }
}

/** Un bloque nuevo con los campos que corresponden a su tipo. */
export function nuevoBloque(id: Id, tipo: TipoBloque): Bloque {
  const base: Bloque = { id, orden: 0, titulo: ETIQUETA_TIPO_BLOQUE[tipo], tipo, pasos: [] }
  switch (tipo) {
    case 'circuit':
      return { ...base, rondas: 3, descansoEntreRondasSegundos: 60, descansoTrasUltimaRonda: false }
    case 'for_time':
      return { ...base, rondas: 1 }
    case 'intervals':
      return { ...base, intervalo: { trabajoSegundos: 60, recuperacionSegundos: 60, repeticiones: 6, porDistanciaMetros: null } }
    case 'amrap':
      return { ...base, duracionMinutos: 12 }
    case 'warmup':
    case 'cooldown':
      return { ...base, duracionMinutos: tipo === 'warmup' ? 10 : 5 }
    default:
      return base
  }
}

/** Objetivo inicial de un paso según el bloque y el movimiento (el entrenador lo ajusta). */
export function objetivoInicial(tipo: TipoBloque, m: Pick<MovimientoBiblioteca, 'unidad' | 'tipo'>): ObjetivoPaso {
  if (tipo === 'strength') return { series: 3, repeticiones: m.unidad === 'segundos' ? null : 10, segundos: m.unidad === 'segundos' ? 30 : null }
  if (tipo === 'intervals') return {}
  if (m.unidad === 'metros') return { metros: m.tipo === 'estacion' ? 50 : 500 }
  if (m.unidad === 'repeticiones') return { repeticiones: 15 }
  return { segundos: tipo === 'warmup' || tipo === 'cooldown' ? 300 : 60 }
}

export function nuevoPaso(id: Id, tipoBloque: TipoBloque, m: MovimientoBiblioteca): PasoBloque {
  return {
    id,
    movimientoId: m.id,
    nombre: m.nombre,
    orden: 0,
    objetivo: objetivoInicial(tipoBloque, m),
    descansoSegundos: tipoBloque === 'strength' ? 90 : null,
    notas: null,
    lado: null,
  }
}

// ── Editar (siempre devuelve un plan nuevo con el orden normalizado) ────────

function normalizar(bloques: Bloque[]): Bloque[] {
  return bloques.map((b, i) => ({ ...b, orden: i + 1, pasos: b.pasos.map((p, j) => ({ ...p, orden: j + 1 })) }))
}

export function conBloques(plan: SesionPlanificada, bloques: Bloque[]): SesionPlanificada {
  return { ...plan, bloques: normalizar(bloques) }
}

function mover<T>(lista: T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length) return lista
  const copia = [...lista]
  const [x] = copia.splice(desde, 1)
  copia.splice(hasta, 0, x!)
  return copia
}

export function agregarBloque(plan: SesionPlanificada, bloque: Bloque): SesionPlanificada {
  return conBloques(plan, [...plan.bloques, bloque])
}

export function actualizarBloque(plan: SesionPlanificada, id: Id, cambios: Partial<Omit<Bloque, 'id' | 'pasos'>>): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) => (b.id === id ? { ...b, ...cambios } : b)),
  )
}

/** Cambiar el tipo conserva título personalizado y pasos; suma los campos del tipo nuevo. */
export function cambiarTipoBloque(plan: SesionPlanificada, id: Id, tipo: TipoBloque): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) => {
      if (b.id !== id) return b
      const plantilla = nuevoBloque(b.id, tipo)
      const tituloPorDefecto = b.titulo === ETIQUETA_TIPO_BLOQUE[b.tipo]
      return {
        ...plantilla,
        titulo: tituloPorDefecto ? plantilla.titulo : b.titulo,
        descripcion: b.descripcion ?? null,
        destacado: b.destacado ?? false,
        notas: b.notas ?? null,
        pasos: b.pasos,
      }
    }),
  )
}

export function moverBloque(plan: SesionPlanificada, id: Id, delta: -1 | 1): SesionPlanificada {
  const i = plan.bloques.findIndex((b) => b.id === id)
  return conBloques(plan, mover(plan.bloques, i, i + delta))
}

export function duplicarBloque(plan: SesionPlanificada, id: Id, nuevoId: () => Id): SesionPlanificada {
  const i = plan.bloques.findIndex((b) => b.id === id)
  const b = plan.bloques[i]
  if (!b) return plan
  const copia: Bloque = { ...b, id: nuevoId(), titulo: `${b.titulo} (copia)`, pasos: b.pasos.map((p) => ({ ...p, id: nuevoId() })) }
  const bloques = [...plan.bloques]
  bloques.splice(i + 1, 0, copia)
  return conBloques(plan, bloques)
}

export function eliminarBloque(plan: SesionPlanificada, id: Id): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.filter((b) => b.id !== id),
  )
}

export function agregarPaso(plan: SesionPlanificada, bloqueId: Id, paso: PasoBloque): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) => (b.id === bloqueId ? { ...b, pasos: [...b.pasos, paso] } : b)),
  )
}

export function actualizarPaso(
  plan: SesionPlanificada,
  bloqueId: Id,
  pasoId: Id,
  cambios: Partial<Omit<PasoBloque, 'id' | 'objetivo'>> & { objetivo?: Partial<ObjetivoPaso> },
): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) =>
      b.id !== bloqueId
        ? b
        : {
            ...b,
            pasos: b.pasos.map((p) => (p.id === pasoId ? { ...p, ...cambios, objetivo: { ...p.objetivo, ...cambios.objetivo } } : p)),
          },
    ),
  )
}

export function moverPaso(plan: SesionPlanificada, bloqueId: Id, pasoId: Id, delta: -1 | 1): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) => {
      if (b.id !== bloqueId) return b
      const i = b.pasos.findIndex((p) => p.id === pasoId)
      return { ...b, pasos: mover(b.pasos, i, i + delta) }
    }),
  )
}

export function eliminarPaso(plan: SesionPlanificada, bloqueId: Id, pasoId: Id): SesionPlanificada {
  return conBloques(
    plan,
    plan.bloques.map((b) => (b.id === bloqueId ? { ...b, pasos: b.pasos.filter((p) => p.id !== pasoId) } : b)),
  )
}

/** Copia una plantilla (o una sesión) con ids nuevos, lista para editar o asignar. */
export function copiarPlan(
  origen: SesionPlanificada,
  p: { id: Id; nuevoId: () => Id; ahora: Date; esPlantilla: boolean; entrenadorId: Id },
): SesionPlanificada {
  const ahora = p.ahora.toISOString()
  return {
    ...origen,
    id: p.id,
    entrenadorId: p.entrenadorId,
    esPlantilla: p.esPlantilla,
    plantillaOrigenId: origen.esPlantilla ? origen.id : (origen.plantillaOrigenId ?? null),
    estado: 'borrador',
    bloques: origen.bloques.map((b) => ({ ...b, id: p.nuevoId(), pasos: b.pasos.map((x) => ({ ...x, id: p.nuevoId() })) })),
    creadaEn: ahora,
    actualizadaEn: ahora,
    version: 1,
  }
}

// ── Validar ──────────────────────────────────────────────────────────────

export interface Problema {
  /** Bloque y paso afectados, si los hay: el constructor los señala en su lugar. */
  bloqueId?: Id
  pasoId?: Id
  mensaje: string
}

const positivo = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

/** Lo que falta para que la sesión esté lista. Vacío = se puede marcar lista y asignar. */
export function validarPlan(plan: SesionPlanificada): Problema[] {
  const r: Problema[] = []
  if (!plan.titulo.trim()) r.push({ mensaje: 'Poné un título a la sesión.' })
  if (plan.bloques.length === 0) r.push({ mensaje: 'Agregá al menos un bloque.' })
  for (const b of plan.bloques) {
    const nombre = `«${b.titulo.trim() || ETIQUETA_TIPO_BLOQUE[b.tipo]}»`
    if (!b.titulo.trim()) r.push({ bloqueId: b.id, mensaje: `El bloque ${b.orden} no tiene título.` })
    if (b.pasos.length === 0) r.push({ bloqueId: b.id, mensaje: `${nombre} no tiene movimientos.` })
    if ((b.tipo === 'circuit' || b.tipo === 'for_time') && !positivo(b.rondas))
      r.push({ bloqueId: b.id, mensaje: `${nombre}: indicá cuántas rondas.` })
    if (b.tipo === 'amrap' && !positivo(b.duracionMinutos)) r.push({ bloqueId: b.id, mensaje: `${nombre}: indicá la duración del AMRAP.` })
    if (b.tipo === 'intervals') {
      const iv = b.intervalo
      if (!iv || !positivo(iv.repeticiones)) r.push({ bloqueId: b.id, mensaje: `${nombre}: indicá cuántas repeticiones de intervalo.` })
      if (iv && !positivo(iv.trabajoSegundos) && !positivo(iv.porDistanciaMetros))
        r.push({ bloqueId: b.id, mensaje: `${nombre}: indicá el tiempo o la distancia de cada esfuerzo.` })
    }
    for (const p of b.pasos) {
      const o = p.objetivo
      if (b.tipo === 'intervals' || b.tipo === 'amrap') {
        if (b.tipo === 'amrap' && !positivo(o.metros) && !positivo(o.repeticiones) && !positivo(o.segundos))
          r.push({ bloqueId: b.id, pasoId: p.id, mensaje: `${p.nombre}: indicá metros, repeticiones o segundos.` })
        continue
      }
      if (b.tipo === 'strength') {
        if (!positivo(o.series)) r.push({ bloqueId: b.id, pasoId: p.id, mensaje: `${p.nombre}: indicá las series.` })
        if (!positivo(o.repeticiones) && !positivo(o.segundos))
          r.push({ bloqueId: b.id, pasoId: p.id, mensaje: `${p.nombre}: indicá repeticiones o segundos por serie.` })
        continue
      }
      if (!positivo(o.metros) && !positivo(o.repeticiones) && !positivo(o.segundos))
        r.push({ bloqueId: b.id, pasoId: p.id, mensaje: `${p.nombre}: indicá metros, repeticiones o segundos.` })
    }
  }
  return r
}

// ── Duración ─────────────────────────────────────────────────────────────

/**
 * Ritmos de referencia SOLO para estimar la duración cuando el entrenador
 * no la fija: la app los presenta siempre como estimación.
 */
const SEGUNDOS_POR_METRO: Record<string, number> = { carrera: 0.33, ergometro: 0.26, estacion: 0.9 }
const SEGUNDOS_POR_REPETICION = 3
const TRANSICION_SEGUNDOS = 15

function segundosDePaso(p: PasoBloque, movimientos: readonly MovimientoBiblioteca[]): { s: number; estimado: boolean } {
  const o = p.objetivo
  if (positivo(o.segundos)) return { s: o.segundos, estimado: false }
  const tipo = movimientoPorId(movimientos, p.movimientoId)?.tipo ?? 'estacion'
  if (positivo(o.metros)) return { s: o.metros * (SEGUNDOS_POR_METRO[tipo] ?? 0.5), estimado: true }
  if (positivo(o.repeticiones)) return { s: o.repeticiones * SEGUNDOS_POR_REPETICION, estimado: true }
  return { s: 0, estimado: true }
}

/** Duración de un bloque en segundos y si es una estimación. */
export function duracionBloque(b: Bloque, movimientos: readonly MovimientoBiblioteca[] = MOVIMIENTOS_HIBRIDOS): { segundos: number; estimada: boolean } {
  if (positivo(b.duracionMinutos) && b.tipo !== 'for_time') return { segundos: b.duracionMinutos * 60, estimada: false }
  let estimada = false
  const sumar = (x: { s: number; estimado: boolean }) => {
    if (x.estimado) estimada = true
    return x.s
  }
  if (b.tipo === 'intervals' && b.intervalo) {
    const iv = b.intervalo
    const trabajo = positivo(iv.porDistanciaMetros)
      ? sumar({ s: iv.porDistanciaMetros * SEGUNDOS_POR_METRO.carrera!, estimado: true })
      : iv.trabajoSegundos
    return { segundos: iv.repeticiones * trabajo + Math.max(0, iv.repeticiones - 1) * iv.recuperacionSegundos, estimada }
  }
  if (b.tipo === 'strength') {
    let total = 0
    for (const p of b.pasos) {
      const series = positivo(p.objetivo.series) ? p.objetivo.series : 1
      const serie = positivo(p.objetivo.segundos)
        ? p.objetivo.segundos
        : sumar({ s: (p.objetivo.repeticiones ?? 0) * SEGUNDOS_POR_REPETICION, estimado: true })
      total += series * serie + Math.max(0, series - 1) * (p.descansoSegundos ?? 0) + TRANSICION_SEGUNDOS
    }
    return { segundos: total, estimada: true }
  }
  const rondas = positivo(b.rondas) ? b.rondas : 1
  const vuelta = b.pasos.reduce((t, p) => t + sumar(segundosDePaso(p, movimientos)) + (p.descansoSegundos ?? 0), 0)
  const descansos = (b.descansoEntreRondasSegundos ?? 0) * (rondas - 1 + (b.descansoTrasUltimaRonda ? 1 : 0))
  return { segundos: rondas * vuelta + descansos, estimada }
}

/** Duración total en minutos (redondeada) y si alguna parte es estimada. */
export function duracionPlan(plan: SesionPlanificada, movimientos: readonly MovimientoBiblioteca[] = MOVIMIENTOS_HIBRIDOS) {
  let segundos = 0
  let estimada = false
  for (const b of plan.bloques) {
    const d = duracionBloque(b, movimientos)
    segundos += d.segundos
    estimada ||= d.estimada
  }
  return { minutos: Math.round(segundos / 60), estimada }
}

// ── Plantilla de simulación ───────────────────────────────────────────────

/**
 * Simulación con el orden de la carrera: 8 tramos de carrera de 1 km
 * alternados con las 8 estaciones, con las distancias del formato. Es
 * editable: las cargas quedan vacías porque dependen de la división y del
 * reglamento vigente, que el entrenador configura.
 */
export function plantillaSimulacion(p: { id: Id; entrenadorId: Id; nuevoId: () => Id; ahora: Date }): SesionPlanificada {
  const plan = nuevoPlan({ id: p.id, entrenadorId: p.entrenadorId, modalidad: 'hybrid', ahora: p.ahora, esPlantilla: true })
  const pasoDe = (movimientoId: string): PasoBloque => {
    const m = movimientoPorId(MOVIMIENTOS_HIBRIDOS, movimientoId)!
    const ref = m.referenciaCompetencia
    return {
      id: p.nuevoId(),
      movimientoId,
      nombre: m.nombre,
      orden: 0,
      objetivo: ref?.unidad === 'reps' ? { repeticiones: ref.valor } : { metros: ref?.valor ?? null },
      notas: m.conCarga ? 'Carga según división y reglamento vigente.' : null,
    }
  }
  const pasos: PasoBloque[] = []
  for (const estacion of ESTACIONES_EN_ORDEN) pasos.push(pasoDe('hx-carrera'), pasoDe(estacion))
  const calentamiento: Bloque = {
    ...nuevoBloque(p.nuevoId(), 'warmup'),
    descripcion: 'Trote suave y movilidad',
    pasos: [
      { id: p.nuevoId(), movimientoId: 'hx-trote-suave', nombre: 'Trote suave', orden: 0, objetivo: { segundos: 600 } },
      { id: p.nuevoId(), movimientoId: 'hx-movilidad', nombre: 'Movilidad', orden: 0, objetivo: { segundos: 300 } },
    ],
    duracionMinutos: 15,
  }
  const simulacion: Bloque = {
    ...nuevoBloque(p.nuevoId(), 'for_time'),
    titulo: 'Simulación completa',
    descripcion: '8 × 1 km de carrera + 8 estaciones',
    destacado: true,
    pasos,
  }
  const calma: Bloque = {
    ...nuevoBloque(p.nuevoId(), 'cooldown'),
    descripcion: 'Caminata y movilidad suave',
    pasos: [
      { id: p.nuevoId(), movimientoId: 'hx-caminata', nombre: 'Caminata', orden: 0, objetivo: { segundos: 300 } },
      { id: p.nuevoId(), movimientoId: 'hx-movilidad', nombre: 'Movilidad', orden: 0, objetivo: { segundos: 300 } },
    ],
    duracionMinutos: 10,
  }
  return {
    ...conBloques(plan, [calentamiento, simulacion, calma]),
    titulo: 'Simulación de carrera',
    subtitulo: 'Preparación HYROX',
    foco: 'Simulación',
    configuracionCarrera: { division: null, reglamento: null, notas: 'Configurá cargas y alturas según la división y el reglamento vigente.' },
  }
}

/** Lee un plan guardado (de cualquier versión del esquema) al formato actual. */
export function leerPlan(dato: unknown): SesionPlanificada | null {
  if (!dato || typeof dato !== 'object') return null
  const p = dato as Partial<SesionPlanificada>
  if (typeof p.id !== 'string' || !Array.isArray(p.bloques)) return null
  // Esquema 1 es el actual; acá se adaptarán los siguientes.
  return { ...(p as SesionPlanificada), esquema: ESQUEMA_PLAN }
}
