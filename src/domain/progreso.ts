import { aFechaISO, desdeFechaISO, diaSemanaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import type { AsignacionRutina, Id, UnidadCarga } from './modelos'
import { metaSemanal, seguimientoDe } from './seguimiento'
import { lunesDe } from './semana'
import { programaVigenteEn } from './vigencia'
import type { EjercicioSesion, SerieSesion, SesionActiva } from './sesion-activa'

/*
 * Cálculos de progreso. Todo sale de las sesiones registradas y de las
 * rutinas programadas; nada se estima ni se completa a ojo. Son funciones
 * puras: la pantalla solo las muestra.
 */

// ── Período ────────────────────────────────────────────────────────────────

export type Periodo = '30d' | '3m' | '6m' | '1a' | 'todo'

export interface Rango {
  desde: FechaISO
  hasta: FechaISO
}

function restarMeses(fecha: Date, meses: number): Date {
  const objetivo = new Date(fecha.getFullYear(), fecha.getMonth() - meses, 1)
  const ultimoDia = new Date(objetivo.getFullYear(), objetivo.getMonth() + 1, 0).getDate()
  objetivo.setDate(Math.min(fecha.getDate(), ultimoDia))
  return objetivo
}

/**
 * Rango de fechas de un período, hasta hoy inclusive. «Últimos 3 meses» el
 * 15/11 va del 16/08 al 15/11. «Todo» empieza en el primer dato que haya.
 */
export function rangoDePeriodo(periodo: Periodo, hoy: Date, inicioHistorial: FechaISO | null): Rango {
  const hasta = aFechaISO(hoy)
  if (periodo === 'todo')
    return {
      desde: inicioHistorial && inicioHistorial < hasta ? inicioHistorial : hasta,
      hasta,
    }
  if (periodo === '30d') return { desde: aFechaISO(sumarDias(hoy, -29)), hasta }
  const meses = periodo === '3m' ? 3 : periodo === '6m' ? 6 : 12
  return { desde: aFechaISO(sumarDias(restarMeses(hoy, meses), 1)), hasta }
}

/** Sesiones completadas dentro del rango, de la más vieja a la más nueva. */
export function completadasEn(sesiones: readonly SesionActiva[], rango: Rango): SesionActiva[] {
  return sesiones
    .filter((s) => s.estado === 'completada' && s.fecha >= rango.desde && s.fecha <= rango.hasta)
    .sort((a, b) => (a.fecha === b.fecha ? a.iniciadaEn.localeCompare(b.iniciadaEn) : a.fecha.localeCompare(b.fecha)))
}

// ── Variación ──────────────────────────────────────────────────────────────

export interface Variacion {
  anterior: number
  actual: number
  diferencia: number
  /** null si no hay una base válida para comparar (valor inicial 0). */
  porcentaje: number | null
}

const redondear = (n: number, decimales = 2) => Math.round(n * 10 ** decimales) / 10 ** decimales

export function variacion(anterior: number, actual: number): Variacion {
  return {
    anterior,
    actual,
    diferencia: redondear(actual - anterior),
    porcentaje: anterior > 0 ? ((actual - anterior) / anterior) * 100 : null,
  }
}

// ── Fuerza ─────────────────────────────────────────────────────────────────

export type UnidadProgreso = UnidadCarga | 'rep' | 's'

/**
 * Una sola métrica comparable por ejercicio:
 * - con carga: la carga máxima de una serie completada;
 * - sin carga: las repeticiones máximas en una serie;
 * - por tiempo y sin carga: los segundos máximos en una serie.
 * Nunca se mezclan en una misma línea: cada combinación es otra evolución.
 */
export type Criterio = 'carga_maxima' | 'repeticiones_maximas' | 'segundos_maximos'

export interface PuntoEvolucion {
  fecha: FechaISO
  valor: number
}

export interface EvolucionEjercicio {
  /** ejercicio + criterio + unidad: identifica la línea. */
  clave: string
  ejercicioId: Id
  nombre: string
  claveFoto: string | null
  criterio: Criterio
  unidad: UnidadProgreso
  puntos: PuntoEvolucion[]
}

function criterioDe(e: EjercicioSesion): {
  criterio: Criterio
  unidad: UnidadProgreso
} {
  if (e.conPeso && e.unidadCarga) return { criterio: 'carga_maxima', unidad: e.unidadCarga }
  if (e.medida === 'tiempo') return { criterio: 'segundos_maximos', unidad: 's' }
  return { criterio: 'repeticiones_maximas', unidad: 'rep' }
}

const hechas = (e: EjercicioSesion): SerieSesion[] => e.series.filter((s) => s.estado === 'completada')

/** Mejor marca del ejercicio en la sesión, según su criterio; null si no registró ninguna. */
export function marcaDeSesion(e: EjercicioSesion): number | null {
  const { criterio } = criterioDe(e)
  const valores = hechas(e)
    .map((s) => (criterio === 'carga_maxima' ? s.carga : s.cantidad))
    .filter((v): v is number => v !== null && v > 0)
  return valores.length ? Math.max(...valores) : null
}

/**
 * Evolución de cada ejercicio en el rango: un punto por fecha con la mejor
 * marca de ese día. Ordenadas por cantidad de registros (las más completas
 * primero) y por nombre.
 */
export function evolucionesDeFuerza(sesiones: readonly SesionActiva[], rango: Rango): EvolucionEjercicio[] {
  const porClave = new Map<string, EvolucionEjercicio & { porFecha: Map<FechaISO, number> }>()
  for (const s of completadasEn(sesiones, rango)) {
    for (const e of s.ejercicios) {
      const marca = marcaDeSesion(e)
      if (marca === null) continue
      const { criterio, unidad } = criterioDe(e)
      const clave = `${e.ejercicioId}|${criterio}|${unidad}`
      let ev = porClave.get(clave)
      if (!ev) {
        ev = {
          clave,
          ejercicioId: e.ejercicioId,
          nombre: e.nombre,
          claveFoto: e.claveFoto,
          criterio,
          unidad,
          puntos: [],
          porFecha: new Map(),
        }
        porClave.set(clave, ev)
      }
      ev.porFecha.set(s.fecha, Math.max(marca, ev.porFecha.get(s.fecha) ?? 0))
    }
  }
  return [...porClave.values()]
    .map(({ porFecha, ...ev }) => ({
      ...ev,
      puntos: [...porFecha.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, valor]) => ({ fecha, valor })),
    }))
    .sort((a, b) => b.puntos.length - a.puntos.length || a.nombre.localeCompare(b.nombre))
}

/** Primera contra última marca del rango. null con menos de dos registros. */
export function variacionDe(ev: Pick<EvolucionEjercicio, 'puntos'>): Variacion | null {
  const primero = ev.puntos[0]
  const ultimo = ev.puntos.at(-1)
  if (!primero || !ultimo || ev.puntos.length < 2) return null
  return variacion(primero.valor, ultimo.valor)
}

export interface RecordPeriodo {
  clave: string
  nombre: string
  claveFoto: string | null
  unidad: UnidadProgreso
  /** La mejor marca del período. */
  valor: number
  /** Primer día del período en que se logró. */
  fecha: FechaISO
  /** La mejor marca de antes del período, la que se superó. */
  anterior: number
}

/**
 * Récords del período: los ejercicios cuya mejor marca en el rango supera la
 * mejor de todo lo anterior al rango. Sin registros anteriores no hay contra
 * qué comparar y no cuenta. El más nuevo primero.
 */
export function recordsDelPeriodo(sesiones: readonly SesionActiva[], rango: Rango): RecordPeriodo[] {
  const previas = completadasEn(sesiones, { desde: '0000-01-01', hasta: rango.desde }).filter((s) => s.fecha < rango.desde)
  const antes = new Map<string, number>()
  for (const s of previas)
    for (const e of s.ejercicios) {
      const marca = marcaDeSesion(e)
      if (marca === null) continue
      const { criterio, unidad } = criterioDe(e)
      const clave = `${e.ejercicioId}|${criterio}|${unidad}`
      antes.set(clave, Math.max(marca, antes.get(clave) ?? 0))
    }
  const records: RecordPeriodo[] = []
  for (const ev of evolucionesDeFuerza(sesiones, rango)) {
    const anterior = antes.get(ev.clave)
    if (anterior === undefined) continue
    const mejor = Math.max(...ev.puntos.map((p) => p.valor))
    if (mejor <= anterior) continue
    const fecha = ev.puntos.find((p) => p.valor === mejor)!.fecha
    records.push({ clave: ev.clave, nombre: ev.nombre, claveFoto: ev.claveFoto, unidad: ev.unidad, valor: mejor, fecha, anterior })
  }
  return records.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.nombre.localeCompare(b.nombre))
}

/** Con menos registros que esto, un avance va después de los que tienen más historia. */
export const REGISTROS_PARA_AVANCE = 3

export type Avance = EvolucionEjercicio & {
  variacion: Variacion & { porcentaje: number }
}

/**
 * Ejercicios que mejoraron en el rango. Primero los que tienen al menos
 * REGISTROS_PARA_AVANCE registros (un salto entre dos sesiones no pesa más
 * que una tendencia sostenida); dentro de cada grupo, por porcentaje.
 */
export function principalesAvances(evoluciones: readonly EvolucionEjercicio[]): Avance[] {
  const avances: Avance[] = []
  for (const ev of evoluciones) {
    const v = variacionDe(ev)
    if (!v || v.porcentaje === null || v.diferencia <= 0) continue
    avances.push({ ...ev, variacion: { ...v, porcentaje: v.porcentaje } })
  }
  const solida = (a: Avance) => (a.puntos.length >= REGISTROS_PARA_AVANCE ? 1 : 0)
  return avances.sort(
    (a, b) =>
      solida(b) - solida(a) ||
      b.variacion.porcentaje - a.variacion.porcentaje ||
      b.puntos.length - a.puntos.length ||
      a.nombre.localeCompare(b.nombre),
  )
}

// ── Constancia ─────────────────────────────────────────────────────────────

export type Agrupacion = 'semana' | 'mes'

/** Hasta 14 semanas se ve por semana; más largo, por mes. */
export function agrupacionPara(rango: Rango): Agrupacion {
  const dias = (desdeFechaISO(rango.hasta).getTime() - desdeFechaISO(rango.desde).getTime()) / 86_400_000 + 1
  return dias <= 14 * 7 ? 'semana' : 'mes'
}

/** Qué entrenamiento toca cada día (la misma regla de vigencia que el Inicio y Mi programa). */
export function programadaEn(
  asignaciones: readonly AsignacionRutina[],
  fecha: Date,
  hoyISO: FechaISO,
): { asignacionId: Id; diaId: Id } | null {
  const iso = aFechaISO(fecha)
  const diaSemana = diaSemanaISO(fecha)
  for (const a of asignaciones) {
    if (seguimientoDe(a) === 'orden' || !programaVigenteEn(a, iso, hoyISO)) continue
    const cita = a.calendario.find((c) => c.diaSemana === diaSemana)
    if (cita && a.plantilla.dias.some((d) => d.id === cita.diaId)) return { asignacionId: a.id, diaId: cita.diaId }
  }
  return null
}

export interface ConteoConstancia {
  /** Entrenamientos que tocaban (los de hoy, solo si ya se hicieron). */
  programadas: number
  /** Programados que se cumplieron. */
  cumplidas: number
  /** Todas las sesiones completadas, programadas o no. */
  realizadas: number
}

export interface TramoConstancia extends ConteoConstancia {
  desde: FechaISO
  hasta: FechaISO
}

export interface Constancia extends ConteoConstancia {
  /** cumplidas / programadas, de 0 a 100. null si no había nada programado. */
  porcentaje: number | null
  tramos: TramoConstancia[]
  agrupacion: Agrupacion
}

/**
 * Cuenta una ventana de una semana como máximo. Dentro de la semana, un
 * entrenamiento hecho otro día igual cumple (si el martes se hizo lo del
 * lunes, no se cuenta como faltado). Un día sin nada programado nunca resta.
 */
function contarSemana(
  asignaciones: readonly AsignacionRutina[],
  completadas: readonly SesionActiva[],
  desde: FechaISO,
  hasta: FechaISO,
  hoyISO: FechaISO,
): ConteoConstancia {
  const programadasPor = new Map<Id, number>()
  const hechasPor = new Map<Id, number>()
  let realizadas = 0
  for (const s of completadas) {
    if (s.fecha < desde || s.fecha > hasta) continue
    realizadas++
    hechasPor.set(s.asignacionId, (hechasPor.get(s.asignacionId) ?? 0) + 1)
  }
  for (let f = desdeFechaISO(desde); aFechaISO(f) <= hasta; f = sumarDias(f, 1)) {
    const iso = aFechaISO(f)
    if (iso > hoyISO) break
    const toca = programadaEn(asignaciones, f, hoyISO)
    if (!toca) continue
    // Hoy no cuenta como faltado mientras el día no terminó.
    if (iso === hoyISO && !completadas.some((s) => s.fecha === iso && s.asignacionId === toca.asignacionId)) continue
    programadasPor.set(toca.asignacionId, (programadasPor.get(toca.asignacionId) ?? 0) + 1)
  }
  // En orden la meta de la semana es la cantidad de días de la rutina; mientras la
  // semana no terminó, lo que falta todavía no cuenta como faltado.
  for (const a of asignaciones) {
    if (seguimientoDe(a) !== 'orden' || !programaVigenteEn(a, desde, hoyISO) && !programaVigenteEn(a, hasta, hoyISO)) continue
    const hechas = hechasPor.get(a.id) ?? 0
    const meta = metaSemanal(a)
    programadasPor.set(a.id, hasta < hoyISO ? meta : Math.min(meta, hechas))
  }
  let programadas = 0
  let cumplidas = 0
  for (const [id, n] of programadasPor) {
    programadas += n
    cumplidas += Math.min(n, hechasPor.get(id) ?? 0)
  }
  return { programadas, cumplidas, realizadas }
}

/** Semanas (de lunes a domingo) que tocan el rango, recortadas a sus bordes. */
function semanasDe(rango: Rango): Rango[] {
  const r: Rango[] = []
  for (let lunes = lunesDe(desdeFechaISO(rango.desde)); aFechaISO(lunes) <= rango.hasta; lunes = sumarDias(lunes, 7)) {
    const ini = aFechaISO(lunes)
    const fin = aFechaISO(sumarDias(lunes, 6))
    r.push({
      desde: ini < rango.desde ? rango.desde : ini,
      hasta: fin > rango.hasta ? rango.hasta : fin,
    })
  }
  return r
}

const sumar = (a: ConteoConstancia, b: ConteoConstancia): ConteoConstancia => ({
  programadas: a.programadas + b.programadas,
  cumplidas: a.cumplidas + b.cumplidas,
  realizadas: a.realizadas + b.realizadas,
})
const CERO: ConteoConstancia = { programadas: 0, cumplidas: 0, realizadas: 0 }

/**
 * Mes de una semana: el de su día del medio (el jueves en una semana entera,
 * como las semanas ISO). Una semana recortada por el borde del rango va al
 * mes de los días que sí entran.
 */
function mesDeSemana(w: Rango): string {
  const inicio = desdeFechaISO(w.desde)
  const largo = Math.round((desdeFechaISO(w.hasta).getTime() - inicio.getTime()) / 86_400_000) + 1
  return aFechaISO(sumarDias(inicio, Math.floor((largo - 1) / 2))).slice(0, 7)
}

export function constancia(
  asignaciones: readonly AsignacionRutina[],
  sesiones: readonly SesionActiva[],
  rango: Rango,
  hoy: Date,
): Constancia {
  const hoyISO = aFechaISO(hoy)
  const completadas = completadasEn(sesiones, rango)
  const semanas = semanasDe(rango).map((w) => ({
    ...w,
    ...contarSemana(asignaciones, completadas, w.desde, w.hasta, hoyISO),
  }))
  const total = semanas.reduce<ConteoConstancia>(sumar, CERO)
  const agrupacion = agrupacionPara(rango)

  let tramos: TramoConstancia[] = semanas
  if (agrupacion === 'mes') {
    const porMes = new Map<string, TramoConstancia>()
    for (const w of semanas) {
      const mes = mesDeSemana(w)
      const previo = porMes.get(mes)
      porMes.set(mes, previo ? { ...sumar(previo, w), desde: previo.desde, hasta: w.hasta } : { ...w })
    }
    tramos = [...porMes.values()]
  }

  return {
    ...total,
    porcentaje: total.programadas > 0 ? (total.cumplidas / total.programadas) * 100 : null,
    tramos,
    agrupacion,
  }
}

/**
 * Racha actual en semanas: semanas seguidas, hasta hoy, en las que se
 * cumplió todo lo programado. Las semanas sin nada programado no cortan ni
 * suman; la semana en curso cuenta si lo que ya tocaba está hecho.
 */
export function rachaSemanas(asignaciones: readonly AsignacionRutina[], sesiones: readonly SesionActiva[], hoy: Date): number {
  const inicio = asignaciones.map((a) => a.fechaInicio).sort()[0]
  if (!inicio) return 0
  const hoyISO = aFechaISO(hoy)
  const completadas = completadasEn(sesiones, { desde: inicio, hasta: hoyISO })
  let racha = 0
  for (let lunes = lunesDe(hoy); aFechaISO(sumarDias(lunes, 6)) >= inicio; lunes = sumarDias(lunes, -7)) {
    const fin = aFechaISO(sumarDias(lunes, 6))
    const c = contarSemana(asignaciones, completadas, aFechaISO(lunes), fin > hoyISO ? hoyISO : fin, hoyISO)
    if (c.programadas === 0) continue
    if (c.cumplidas < c.programadas) break
    racha++
  }
  return racha
}

// ── Rendimiento ────────────────────────────────────────────────────────────

export type MetricaRendimiento = 'volumen' | 'repeticiones' | 'series'

/**
 * Volumen = carga × repeticiones de cada serie completada. Solo cuentan los
 * ejercicios con carga en kg y medidos en repeticiones: los de tiempo, sin
 * peso o de movilidad no tienen un volumen comparable y no se inventa.
 */
export function volumenDeSerie(e: EjercicioSesion, s: SerieSesion): number | null {
  if (s.estado !== 'completada' || !e.conPeso || e.unidadCarga !== 'kg' || e.medida === 'tiempo') return null
  if (s.carga === null || s.carga <= 0 || s.cantidad <= 0) return null
  return s.carga * s.cantidad
}

export interface TotalesRendimiento {
  sesiones: number
  /** null si ninguna serie tenía un volumen calculable. */
  volumen: number | null
  repeticiones: number
  series: number
}

/** Totales de una sesión (o de un solo ejercicio de ella, si se indica). */
export function totalesDeSesion(s: SesionActiva, ejercicioId: Id | null = null): TotalesRendimiento {
  let volumen: number | null = null
  let repeticiones = 0
  let series = 0
  for (const e of s.ejercicios) {
    if (ejercicioId && e.ejercicioId !== ejercicioId) continue
    for (const serie of hechas(e)) {
      series++
      if (e.medida !== 'tiempo') repeticiones += serie.cantidad
      const v = volumenDeSerie(e, serie)
      if (v !== null) volumen = (volumen ?? 0) + v
    }
  }
  return {
    sesiones: series > 0 ? 1 : 0,
    volumen: volumen === null ? null : redondear(volumen),
    repeticiones,
    series,
  }
}

function sumarTotales(a: TotalesRendimiento, b: TotalesRendimiento): TotalesRendimiento {
  return {
    sesiones: a.sesiones + b.sesiones,
    volumen: a.volumen === null && b.volumen === null ? null : redondear((a.volumen ?? 0) + (b.volumen ?? 0)),
    repeticiones: a.repeticiones + b.repeticiones,
    series: a.series + b.series,
  }
}

const SIN_TOTALES: TotalesRendimiento = {
  sesiones: 0,
  volumen: null,
  repeticiones: 0,
  series: 0,
}

export function totalesRendimiento(sesiones: readonly SesionActiva[], rango: Rango, ejercicioId: Id | null = null): TotalesRendimiento {
  return completadasEn(sesiones, rango)
    .map((s) => totalesDeSesion(s, ejercicioId))
    .reduce(sumarTotales, SIN_TOTALES)
}

export interface TramoRendimiento {
  desde: FechaISO
  hasta: FechaISO
  totales: TotalesRendimiento
}

/** Totales por semana o por mes (según el largo del rango). */
export function rendimientoPorTramo(
  sesiones: readonly SesionActiva[],
  rango: Rango,
  ejercicioId: Id | null = null,
): { agrupacion: Agrupacion; tramos: TramoRendimiento[] } {
  const agrupacion = agrupacionPara(rango)
  const completadas = completadasEn(sesiones, rango)
  const semanas = semanasDe(rango).map((w) => ({
    ...w,
    totales: completadas
      .filter((s) => s.fecha >= w.desde && s.fecha <= w.hasta)
      .map((s) => totalesDeSesion(s, ejercicioId))
      .reduce(sumarTotales, SIN_TOTALES),
  }))
  if (agrupacion === 'semana') return { agrupacion, tramos: semanas }
  const porMes = new Map<string, TramoRendimiento>()
  for (const w of semanas) {
    const mes = mesDeSemana(w)
    const previo = porMes.get(mes)
    porMes.set(
      mes,
      previo
        ? {
            desde: previo.desde,
            hasta: w.hasta,
            totales: sumarTotales(previo.totales, w.totales),
          }
        : w,
    )
  }
  return { agrupacion, tramos: [...porMes.values()] }
}

export function valorDeMetrica(t: TotalesRendimiento, m: MetricaRendimiento): number | null {
  return m === 'volumen' ? t.volumen : m === 'repeticiones' ? t.repeticiones : t.series
}

export interface Comparacion {
  diaId: Id
  rutina: string
  anterior: { fecha: FechaISO; valor: number }
  actual: { fecha: FechaISO; valor: number }
  variacion: Variacion
}

/**
 * Sesiones equivalentes: el mismo día de rutina. Compara la última con la
 * anterior dentro del rango, con la métrica elegida. Una variación de
 * volumen no dice si hubo más fuerza: puede venir de más series o repeticiones.
 */
export function comparacionesEquivalentes(sesiones: readonly SesionActiva[], rango: Rango, metrica: MetricaRendimiento): Comparacion[] {
  const porDia = new Map<Id, SesionActiva[]>()
  for (const s of completadasEn(sesiones, rango)) porDia.set(s.diaId, [...(porDia.get(s.diaId) ?? []), s])
  const r: Comparacion[] = []
  for (const [diaId, lista] of porDia) {
    const conValor = lista
      .map((s) => ({ s, valor: valorDeMetrica(totalesDeSesion(s), metrica) }))
      .filter((x): x is { s: SesionActiva; valor: number } => x.valor !== null && x.valor > 0)
    const actual = conValor.at(-1)
    const anterior = conValor.at(-2)
    if (!actual || !anterior) continue
    r.push({
      diaId,
      rutina: actual.s.rutina,
      anterior: { fecha: anterior.s.fecha, valor: anterior.valor },
      actual: { fecha: actual.s.fecha, valor: actual.valor },
      variacion: variacion(anterior.valor, actual.valor),
    })
  }
  return r.sort((a, b) => b.actual.fecha.localeCompare(a.actual.fecha))
}

/** Duración real de una sesión (sin las pausas), en ms. null si no terminó. */
export function duracionMs(s: SesionActiva): number | null {
  if (!s.finalizadaEn) return null
  return Math.max(0, new Date(s.finalizadaEn).getTime() - new Date(s.iniciadaEn).getTime() - s.tiempoPausadoMs)
}

/** Primera fecha con datos: sesiones o inicio de una rutina asignada. */
export function inicioDelHistorial(asignaciones: readonly AsignacionRutina[], sesiones: readonly SesionActiva[]): FechaISO | null {
  const fechas = [
    ...asignaciones.map((a) => a.fechaInicio),
    ...sesiones.filter((s) => s.estado === 'completada').map((s) => s.fecha),
  ].sort()
  return fechas[0] ?? null
}
