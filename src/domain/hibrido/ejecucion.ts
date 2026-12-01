import { aFechaISO, esFechaISO, type FechaISO } from '@/lib/fechas'
import type { Id } from '../modelos'
import { sesionDisponible, SesionNoDisponible } from '../sesion-activa'
import type { Bloque, Lado, MovimientoBiblioteca, ObjetivoPaso, SesionPlanificada, TipoBloque } from './modelos'

/**
 * Ejecución de una sesión por bloques.
 *
 * Al empezar, el plan se copia y se «desarrolla» en una lista lineal de
 * ítems: cada ronda, serie, intervalo y descanso es un ítem con su clave
 * estable. Así una ronda repetida no se carga a mano, el progreso es un
 * índice y cada resultado queda asociado a su ítem.
 *
 * Los tiempos se guardan como marcas (inicio y acumulado), nunca como un
 * contador que avanza: al reabrir la app se recalcula contra el reloj y no
 * se cuenta dos veces. Con la app suspendida no se promete precisión de
 * segundo; el tiempo transcurrido se calcula al volver.
 */

export const ESQUEMA_EJECUCION = 1

export type MedidaItem = 'metros' | 'repeticiones' | 'segundos'

interface ItemBase {
  /** Estable: no cambia si se reabre la sesión. */
  clave: string
  bloqueIndice: number
}

export interface ItemPaso extends ItemBase {
  tipo: 'paso'
  pasoId: Id
  movimientoId: Id
  nombre: string
  /** Medida principal del objetivo. */
  medida: MedidaItem
  objetivo: ObjetivoPaso
  conCarga: boolean
  lado: Lado | null
  notas: string | null
  ronda: number | null
  rondas: number | null
  serie: number | null
  series: number | null
  /** Con tiempo objetivo, el reloj del ítem es una cuenta regresiva. */
  cuentaRegresivaSegundos: number | null
  /** Intervalo: al llegar a cero se completa solo. */
  autoCompletar: boolean
}

export interface ItemDescanso extends ItemBase {
  tipo: 'descanso'
  segundos: number
  motivo: 'entre_rondas' | 'entre_series' | 'tras_paso' | 'recuperacion'
  ronda: number | null
  rondas: number | null
}

/** AMRAP: una cuenta regresiva para todo el bloque; se registran las rondas logradas. */
export interface ItemAmrap extends ItemBase {
  tipo: 'amrap'
  segundos: number
  pasos: { nombre: string; movimientoId: Id; objetivo: ObjetivoPaso }[]
}

export type ItemEjecucion = ItemPaso | ItemDescanso | ItemAmrap

export interface ResultadoItem {
  metros?: number | null
  repeticiones?: number | null
  cargaKg?: number | null
  /** Tiempo real registrado (cronometrado o cargado a mano), en segundos. */
  segundos?: number | null
  ritmo?: string | null
  /** AMRAP: rondas completas y repeticiones extra. */
  rondas?: number | null
  nota?: string | null
  completadoEn: string
  /** Se pasó sin hacerlo (por ejemplo, un descanso salteado). */
  omitido?: boolean
}

/** Reloj de un ítem: acumulado + tramo en marcha desde `corriendoDesde`. */
export interface RelojItem {
  acumuladoMs: number
  corriendoDesde: string | null
  /** Ajuste del descanso (+/−) en segundos. */
  ajusteSegundos?: number
}

export type EstadoEjecucion = 'en_curso' | 'completada' | 'abandonada'

export interface EjecucionHibrida {
  id: Id
  esquema: number
  clienteId: Id
  asignacionId: Id
  planId: Id
  fecha: FechaISO
  /** Copia del plan como estaba al empezar: lo que se edite después no cambia esta sesión. */
  plan: SesionPlanificada
  items: ItemEjecucion[]
  indiceActual: number
  resultados: Record<string, ResultadoItem>
  relojes: Record<string, RelojItem>
  iniciadaEn: string
  finalizadaEn: string | null
  pausada: boolean
  pausadaDesde: string | null
  tiempoPausadoMs: number
  estado: EstadoEjecucion
  /** Esfuerzo percibido (1 a 10) y notas del alumno al terminar. */
  rpe: number | null
  notas: string | null
  /** Revisión del entrenador. */
  revision: { nota: string; en: string } | null
  /** Quién hizo el último cambio: el dispositivo del alumno o el entrenador. */
  fuente: 'alumno' | 'entrenador'
  version: number
  actualizadaEn: string
  sincronizada: boolean
}

// ── Desarrollar el plan ───────────────────────────────────────────────────

const positivo = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

function medidaDe(o: ObjetivoPaso, m: MovimientoBiblioteca | undefined): MedidaItem {
  if (positivo(o.metros)) return 'metros'
  if (positivo(o.repeticiones)) return 'repeticiones'
  if (positivo(o.segundos)) return 'segundos'
  return m?.unidad ?? 'repeticiones'
}

/**
 * Lista lineal de lo que se hace, en orden. Reglas:
 * - Circuito y por tiempo: la secuencia se repite `rondas` veces; el descanso
 *   entre rondas no va después de la última, salvo que se configure.
 * - Fuerza: una entrada por serie; el descanso va entre series y no después
 *   de la última serie del bloque.
 * - Intervalos: esfuerzo y recuperación alternados (sin recuperación al
 *   final); con varios movimientos, se turnan.
 * - AMRAP: una sola entrada con la cuenta regresiva del bloque.
 * - Calentamiento, resistencia y vuelta a la calma: cada paso una vez.
 */
export function desarrollarPlan(plan: SesionPlanificada, movimientos: readonly MovimientoBiblioteca[]): ItemEjecucion[] {
  const items: ItemEjecucion[] = []
  const mov = (id: Id) => movimientos.find((m) => m.id === id)

  plan.bloques.forEach((b: Bloque, bi) => {
    const clave = (...partes: (string | number)[]) => [b.id, ...partes].join(':')
    const paso = (p: Bloque['pasos'][number], extra: Partial<ItemPaso>, sufijo: (string | number)[]): ItemPaso => {
      const m = mov(p.movimientoId)
      return {
        tipo: 'paso',
        clave: clave(p.id, ...sufijo),
        bloqueIndice: bi,
        pasoId: p.id,
        movimientoId: p.movimientoId,
        nombre: p.nombre,
        medida: medidaDe(p.objetivo, m),
        objetivo: p.objetivo,
        conCarga: (m?.conCarga ?? false) || positivo(p.objetivo.cargaKg),
        lado: p.lado ?? null,
        notas: p.notas ?? null,
        ronda: null,
        rondas: null,
        serie: null,
        series: null,
        cuentaRegresivaSegundos: positivo(p.objetivo.segundos) && !positivo(p.objetivo.metros) && !positivo(p.objetivo.repeticiones) ? p.objetivo.segundos : null,
        autoCompletar: false,
        ...extra,
      }
    }
    const descanso = (segundos: number | null | undefined, motivo: ItemDescanso['motivo'], sufijo: (string | number)[], ronda: number | null = null, rondas: number | null = null) => {
      if (positivo(segundos)) items.push({ tipo: 'descanso', clave: clave('descanso', ...sufijo), bloqueIndice: bi, segundos, motivo, ronda, rondas })
    }

    switch (b.tipo as TipoBloque) {
      case 'strength': {
        b.pasos.forEach((p, pi) => {
          const series = positivo(p.objetivo.series) ? p.objetivo.series : 1
          for (let s = 1; s <= series; s++) {
            items.push(paso(p, { serie: s, series }, ['serie', s]))
            const ultima = pi === b.pasos.length - 1 && s === series
            if (!ultima) descanso(p.descansoSegundos, 'entre_series', [p.id, s])
          }
        })
        break
      }
      case 'intervals': {
        const iv = b.intervalo
        if (!iv || b.pasos.length === 0) break
        for (let r = 1; r <= iv.repeticiones; r++) {
          const p = b.pasos[(r - 1) % b.pasos.length]!
          const porDistancia = positivo(iv.porDistanciaMetros)
          items.push(
            paso(
              { ...p, objetivo: { ...p.objetivo, ...(porDistancia ? { metros: iv.porDistanciaMetros ?? null } : { segundos: iv.trabajoSegundos }) } },
              {
                ronda: r,
                rondas: iv.repeticiones,
                medida: porDistancia ? 'metros' : 'segundos',
                cuentaRegresivaSegundos: porDistancia ? null : iv.trabajoSegundos,
                autoCompletar: !porDistancia,
              },
              ['intervalo', r],
            ),
          )
          if (r < iv.repeticiones) descanso(iv.recuperacionSegundos, 'recuperacion', ['intervalo', r], r, iv.repeticiones)
        }
        break
      }
      case 'amrap': {
        items.push({
          tipo: 'amrap',
          clave: clave('amrap'),
          bloqueIndice: bi,
          segundos: (b.duracionMinutos ?? 0) * 60,
          pasos: b.pasos.map((p) => ({ nombre: p.nombre, movimientoId: p.movimientoId, objetivo: p.objetivo })),
        })
        break
      }
      default: {
        const rondas = (b.tipo === 'circuit' || b.tipo === 'for_time') && positivo(b.rondas) ? b.rondas : 1
        const conRondas = rondas > 1 || b.tipo === 'circuit'
        for (let r = 1; r <= rondas; r++) {
          b.pasos.forEach((p, pi) => {
            items.push(paso(p, conRondas ? { ronda: r, rondas } : {}, ['ronda', r]))
            const ultimoDelBloque = r === rondas && pi === b.pasos.length - 1
            if (!ultimoDelBloque) descanso(p.descansoSegundos, 'tras_paso', [p.id, r], conRondas ? r : null, conRondas ? rondas : null)
          })
          if (r < rondas || b.descansoTrasUltimaRonda) descanso(b.descansoEntreRondasSegundos, 'entre_rondas', ['ronda', r], r, rondas)
        }
      }
    }
  })
  return items
}

// ── Crear ────────────────────────────────────────────────────────────────

export interface DatosNuevaEjecucion {
  id: Id
  clienteId: Id
  asignacionId: Id
  fecha: FechaISO
  plan: SesionPlanificada
  movimientos: readonly MovimientoBiblioteca[]
  ahora: Date
}

/** Misma regla que las rutinas: nunca se empieza una sesión de una fecha que todavía no llegó. */
export function crearEjecucion(d: DatosNuevaEjecucion): EjecucionHibrida {
  if (!esFechaISO(d.fecha)) throw new Error(`Fecha de sesión inválida: ${d.fecha}`)
  if (!sesionDisponible(d.fecha, aFechaISO(d.ahora))) throw new SesionNoDisponible(d.fecha)
  const ahora = d.ahora.toISOString()
  const items = desarrollarPlan(d.plan, d.movimientos)
  if (items.length === 0) throw new Error('La sesión no tiene nada para hacer.')
  return {
    id: d.id,
    esquema: ESQUEMA_EJECUCION,
    clienteId: d.clienteId,
    asignacionId: d.asignacionId,
    planId: d.plan.id,
    fecha: d.fecha,
    plan: d.plan,
    items,
    indiceActual: 0,
    resultados: {},
    // El reloj del primer ítem arranca con la sesión.
    relojes: { [items[0]!.clave]: { acumuladoMs: 0, corriendoDesde: ahora } },
    iniciadaEn: ahora,
    finalizadaEn: null,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    estado: 'en_curso',
    rpe: null,
    notas: null,
    revision: null,
    fuente: 'alumno',
    version: 1,
    actualizadaEn: ahora,
    sincronizada: false,
  }
}

// ── Relojes ──────────────────────────────────────────────────────────────

export function transcurridoMs(r: RelojItem | undefined, ahora: Date): number {
  if (!r) return 0
  return r.acumuladoMs + (r.corriendoDesde ? Math.max(0, ahora.getTime() - new Date(r.corriendoDesde).getTime()) : 0)
}

/** Duración de la cuenta regresiva del ítem (con el ajuste del descanso), o null si cronometra hacia arriba. */
export function duracionCuentaMs(e: EjecucionHibrida, item: ItemEjecucion): number | null {
  const ajuste = (e.relojes[item.clave]?.ajusteSegundos ?? 0) * 1000
  if (item.tipo === 'descanso') return Math.max(0, item.segundos * 1000 + ajuste)
  if (item.tipo === 'amrap') return item.segundos * 1000
  return item.cuentaRegresivaSegundos ? item.cuentaRegresivaSegundos * 1000 : null
}

/** Lo que queda de la cuenta regresiva del ítem actual (0 si terminó), o null si no tiene. */
export function restanteMs(e: EjecucionHibrida, ahora: Date): number | null {
  const item = e.items[e.indiceActual]
  if (!item) return null
  const total = duracionCuentaMs(e, item)
  if (total === null) return null
  return Math.max(0, total - transcurridoMs(e.relojes[item.clave], ahora))
}

/** Tiempo total de entrenamiento (sin pausas). */
export function tiempoTotalMs(e: EjecucionHibrida, ahora: Date): number {
  const fin = e.finalizadaEn ? new Date(e.finalizadaEn) : e.pausadaDesde ? new Date(e.pausadaDesde) : ahora
  return Math.max(0, fin.getTime() - new Date(e.iniciadaEn).getTime() - e.tiempoPausadoMs)
}

function detener(r: RelojItem | undefined, ahora: Date): RelojItem {
  return { ...(r ?? { acumuladoMs: 0 }), acumuladoMs: transcurridoMs(r, ahora), corriendoDesde: null }
}

function arrancar(r: RelojItem | undefined, ahora: Date): RelojItem {
  if (r?.corriendoDesde) return r
  return { ...(r ?? { acumuladoMs: 0 }), corriendoDesde: ahora.toISOString() }
}

// ── Acciones ─────────────────────────────────────────────────────────────

export type CamposResultado = Partial<Omit<ResultadoItem, 'completadoEn' | 'omitido'>>

export type AccionEjecucion =
  /** Completa el ítem actual con lo que se registró y pasa al siguiente. */
  | { tipo: 'item.completar'; resultado?: CamposResultado }
  /** Corrige el resultado de un ítem ya completado. */
  | { tipo: 'resultado.editar'; clave: string; resultado: CamposResultado }
  | { tipo: 'item.desmarcar'; clave: string }
  | { tipo: 'item.ir'; indice: number }
  | { tipo: 'reloj.alternar' }
  | { tipo: 'reloj.reiniciar' }
  | { tipo: 'descanso.ajustar'; segundos: number }
  /** Termina el descanso (por tiempo cumplido o salteado). */
  | { tipo: 'descanso.terminar'; salteado: boolean }
  | { tipo: 'pausa.alternar' }
  | { tipo: 'sesion.finalizar' }
  | { tipo: 'sesion.descartar' }
  /** Al terminar: esfuerzo percibido y notas del alumno. */
  | { tipo: 'sesion.cierre'; rpe: number | null; notas: string | null }
  /** Revisión del entrenador. */
  | { tipo: 'sesion.revisar'; nota: string }

export const LIMITES_RESULTADO = { metros: 100_000, repeticiones: 9_999, cargaKg: 1_000, segundos: 86_400, rondas: 999 } as const

function limpiar(r: CamposResultado): CamposResultado {
  const salida: CamposResultado = {}
  for (const [k, max] of Object.entries(LIMITES_RESULTADO) as [keyof typeof LIMITES_RESULTADO, number][]) {
    if (!(k in r)) continue
    const v = r[k]
    salida[k] = typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v * 100) / 100)) : null
  }
  if ('ritmo' in r) salida.ritmo = r.ritmo?.trim().slice(0, 40) || null
  if ('nota' in r) salida.nota = r.nota?.trim().slice(0, 500) || null
  return salida
}

/** Lo que se completa por defecto: el objetivo, y el tiempo del reloj del ítem. */
function resultadoPorDefecto(item: ItemEjecucion, tiempoMs: number): CamposResultado {
  const segundos = Math.round(tiempoMs / 1000)
  if (item.tipo === 'amrap') return { rondas: 0, segundos }
  if (item.tipo === 'descanso') return { segundos }
  const o = item.objetivo
  return {
    metros: o.metros ?? null,
    repeticiones: o.repeticiones ?? null,
    cargaKg: item.conCarga ? (o.cargaKg ?? null) : null,
    segundos: item.cuentaRegresivaSegundos ? Math.min(segundos, item.cuentaRegresivaSegundos) || item.cuentaRegresivaSegundos : segundos,
    ritmo: null,
  }
}

function conCambios(e: EjecucionHibrida, ahora: Date, cambios: Partial<EjecucionHibrida>, fuente: EjecucionHibrida['fuente'] = 'alumno'): EjecucionHibrida {
  return { ...e, ...cambios, fuente, version: e.version + 1, actualizadaEn: ahora.toISOString(), sincronizada: false }
}

/** Primer ítem sin completar desde un índice (hacia adelante, después desde el principio). */
export function proximoPendiente(e: Pick<EjecucionHibrida, 'items' | 'resultados'>, desde: number): number | null {
  const n = e.items.length
  for (let k = 0; k < n; k++) {
    const i = (desde + k) % n
    if (!e.resultados[e.items[i]!.clave]) return i
  }
  return null
}

/** Mueve el ítem actual: detiene el reloj del que se deja y arranca el del nuevo (si no está hecho). */
function irA(e: EjecucionHibrida, indice: number, ahora: Date, resultados = e.resultados): Pick<EjecucionHibrida, 'indiceActual' | 'relojes'> {
  const relojes = { ...e.relojes }
  const actual = e.items[e.indiceActual]
  if (actual) relojes[actual.clave] = detener(relojes[actual.clave], ahora)
  const nuevo = e.items[indice]
  if (nuevo && !resultados[nuevo.clave] && !e.pausada) relojes[nuevo.clave] = arrancar(relojes[nuevo.clave], ahora)
  return { indiceActual: indice, relojes }
}

export function progresoEjecucion(e: Pick<EjecucionHibrida, 'items' | 'resultados'>) {
  const hacer = e.items.filter((i) => i.tipo !== 'descanso')
  return { completados: hacer.filter((i) => e.resultados[i.clave] && !e.resultados[i.clave]!.omitido).length, total: hacer.length }
}

/**
 * Aplica una acción. Una sesión terminada solo admite el cierre (RPE y
 * notas) y la revisión del entrenador. En pausa no se registra ni corre
 * ningún reloj; navegar sí se puede.
 */
export function aplicarEjecucion(e: EjecucionHibrida, a: AccionEjecucion, ahora: Date): EjecucionHibrida {
  if (a.tipo === 'sesion.cierre') {
    if (e.estado !== 'completada') return e
    const rpe = a.rpe === null ? null : Math.min(10, Math.max(1, Math.round(a.rpe)))
    return conCambios(e, ahora, { rpe, notas: a.notas?.trim().slice(0, 1000) || null })
  }
  if (a.tipo === 'sesion.revisar') {
    if (e.estado !== 'completada') return e
    return conCambios(e, ahora, { revision: { nota: a.nota.trim().slice(0, 1000), en: ahora.toISOString() } }, 'entrenador')
  }
  if (e.estado !== 'en_curso') return e
  const libreEnPausa = a.tipo === 'pausa.alternar' || a.tipo === 'item.ir' || a.tipo === 'sesion.finalizar' || a.tipo === 'sesion.descartar' || a.tipo === 'resultado.editar'
  if (e.pausada && !libreEnPausa) return e

  const item = e.items[e.indiceActual]

  switch (a.tipo) {
    case 'item.completar': {
      if (!item || e.resultados[item.clave]) return e
      const tiempo = transcurridoMs(e.relojes[item.clave], ahora)
      // Lo que la persona dejó vacío se completa con el objetivo y el tiempo del reloj.
      const cargados = Object.fromEntries(Object.entries(limpiar(a.resultado ?? {})).filter(([, v]) => v != null))
      const resultado: ResultadoItem = { ...resultadoPorDefecto(item, tiempo), ...cargados, completadoEn: ahora.toISOString() }
      const resultados = { ...e.resultados, [item.clave]: resultado }
      const siguiente = proximoPendiente({ items: e.items, resultados }, e.indiceActual + 1 >= e.items.length ? e.indiceActual : e.indiceActual + 1)
      if (siguiente === null) {
        const relojes = { ...e.relojes, [item.clave]: detener(e.relojes[item.clave], ahora) }
        return conCambios(e, ahora, { resultados, relojes })
      }
      return conCambios(e, ahora, { resultados, ...irA(e, siguiente, ahora, resultados) })
    }

    case 'descanso.terminar': {
      if (!item || item.tipo !== 'descanso' || e.resultados[item.clave]) return e
      const tiempo = transcurridoMs(e.relojes[item.clave], ahora)
      // Cumplido por tiempo (incluso con la app cerrada): cuenta lo que duraba, no lo que estuvo cerrada.
      const ms = a.salteado ? tiempo : Math.min(tiempo, duracionCuentaMs(e, item) ?? tiempo)
      const resultados = { ...e.resultados, [item.clave]: { segundos: Math.round(ms / 1000), completadoEn: ahora.toISOString(), omitido: a.salteado } }
      const siguiente = proximoPendiente({ items: e.items, resultados }, e.indiceActual)
      if (siguiente === null) return conCambios(e, ahora, { resultados, relojes: { ...e.relojes, [item.clave]: detener(e.relojes[item.clave], ahora) } })
      return conCambios(e, ahora, { resultados, ...irA(e, siguiente, ahora, resultados) })
    }

    case 'resultado.editar': {
      const previo = e.resultados[a.clave]
      if (!previo) return e
      return conCambios(e, ahora, { resultados: { ...e.resultados, [a.clave]: { ...previo, ...limpiar(a.resultado) } } })
    }

    case 'item.desmarcar': {
      if (!e.resultados[a.clave]) return e
      const resultados = { ...e.resultados }
      delete resultados[a.clave]
      return conCambios(e, ahora, { resultados })
    }

    case 'item.ir': {
      if (a.indice < 0 || a.indice >= e.items.length || a.indice === e.indiceActual) return e
      return conCambios(e, ahora, irA(e, a.indice, ahora))
    }

    case 'reloj.alternar': {
      if (!item || e.resultados[item.clave]) return e
      const r = e.relojes[item.clave]
      return conCambios(e, ahora, { relojes: { ...e.relojes, [item.clave]: r?.corriendoDesde ? detener(r, ahora) : arrancar(r, ahora) } })
    }

    case 'reloj.reiniciar': {
      if (!item || e.resultados[item.clave]) return e
      const r = e.relojes[item.clave]
      return conCambios(e, ahora, {
        relojes: { ...e.relojes, [item.clave]: { ...r, acumuladoMs: 0, corriendoDesde: r?.corriendoDesde ? ahora.toISOString() : null } },
      })
    }

    case 'descanso.ajustar': {
      if (!item || item.tipo !== 'descanso') return e
      const r = e.relojes[item.clave] ?? { acumuladoMs: 0, corriendoDesde: null }
      const ajuste = (r.ajusteSegundos ?? 0) + a.segundos
      // No se puede ajustar por debajo de lo que ya pasó.
      const minimo = Math.ceil(transcurridoMs(r, ahora) / 1000) - item.segundos
      const siguiente = conCambios(e, ahora, { relojes: { ...e.relojes, [item.clave]: { ...r, ajusteSegundos: Math.max(ajuste, minimo, -item.segundos) } } })
      return restanteMs(siguiente, ahora) === 0 ? aplicarEjecucion(siguiente, { tipo: 'descanso.terminar', salteado: false }, ahora) : siguiente
    }

    case 'pausa.alternar': {
      if (!e.pausada) {
        const relojes = item ? { ...e.relojes, [item.clave]: detener(e.relojes[item.clave], ahora) } : e.relojes
        return conCambios(e, ahora, { pausada: true, pausadaDesde: ahora.toISOString(), relojes })
      }
      const pausadoMs = e.pausadaDesde ? Math.max(0, ahora.getTime() - new Date(e.pausadaDesde).getTime()) : 0
      const relojes = item && !e.resultados[item.clave] ? { ...e.relojes, [item.clave]: arrancar(e.relojes[item.clave], ahora) } : e.relojes
      return conCambios(e, ahora, { pausada: false, pausadaDesde: null, tiempoPausadoMs: e.tiempoPausadoMs + pausadoMs, relojes })
    }

    case 'sesion.finalizar':
    case 'sesion.descartar': {
      const pausadoMs = e.pausada && e.pausadaDesde ? Math.max(0, ahora.getTime() - new Date(e.pausadaDesde).getTime()) : 0
      const relojes = item ? { ...e.relojes, [item.clave]: detener(e.relojes[item.clave], ahora) } : e.relojes
      return conCambios(e, ahora, {
        estado: a.tipo === 'sesion.finalizar' ? 'completada' : 'abandonada',
        finalizadaEn: ahora.toISOString(),
        pausada: false,
        pausadaDesde: null,
        tiempoPausadoMs: e.tiempoPausadoMs + pausadoMs,
        relojes,
      })
    }
  }
}

/**
 * Al abrir una sesión guardada (o en cada tic del reloj): si el descanso o
 * el esfuerzo de un intervalo terminó, se da por cumplido una sola vez y se
 * sigue. Lo que terminó con la app cerrada cuenta lo que duraba, no más.
 */
export function ponerAlDia(e: EjecucionHibrida, ahora: Date): EjecucionHibrida {
  let actual = e
  // Como mucho tantos pasos como ítems: nunca un bucle.
  for (let i = 0; i < e.items.length; i++) {
    const item = actual.items[actual.indiceActual]
    if (actual.estado !== 'en_curso' || actual.pausada || !item || actual.resultados[item.clave]) break
    if (restanteMs(actual, ahora) !== 0) break
    if (item.tipo === 'descanso') actual = aplicarEjecucion(actual, { tipo: 'descanso.terminar', salteado: false }, ahora)
    else if (item.tipo === 'paso' && item.autoCompletar) actual = aplicarEjecucion(actual, { tipo: 'item.completar' }, ahora)
    else break
  }
  return actual
}
