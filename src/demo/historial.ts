import type { AsignacionRutina, EjercicioAsignado } from '@/domain/modelos'
import { programadaEn } from '@/domain/progreso'
import { lunesDe } from '@/domain/semana'
import { crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import { aFechaISO, desdeFechaISO, sumarDias } from '@/lib/fechas'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from './datos'

/*
 * Historial ficticio del modo demostración: sesiones completadas desde que
 * empezó la rutina hasta ayer, para que Progreso tenga algo que mostrar.
 * Es determinístico (siempre da lo mismo para la misma fecha) y verosímil:
 * la carga sube cada vez menos, hay semanas de descarga, alguna sesión
 * faltada y dos semanas de vacaciones. La semana en curso está al día, como
 * la muestra el Inicio.
 */

/** Generador pseudoaleatorio con semilla (mulberry32). */
function azar(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const semillaDe = (texto: string) => [...texto].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)

/** Carga redondeada al disco o mancuerna más cercana. */
const redondearCarga = (kg: number) => (kg >= 20 ? Math.round(kg / 2.5) * 2.5 : Math.round(kg))

/** Fracción del progreso total a las `semanas` de empezar: rápido al principio, después más lento. */
function curva(semanas: number, total: number): number {
  const tau = Math.max(1, total * 1.1)
  return (1 - Math.exp(-semanas / tau)) / (1 - Math.exp(-Math.max(1, total) / tau))
}

/** Semanas de vacaciones (sin entrenar), contadas desde el inicio. */
const VACACIONES = [27, 28]

function valoresDe(e: EjercicioAsignado, semana: number, totalSemanas: number, r: () => number) {
  const f = curva(semana, totalSemanas)
  const descarga = semana > 0 && semana % 8 === 7
  const medida = e.medida ?? 'repeticiones'
  const conPeso = e.conPeso ?? e.cargaSugerida !== null

  let carga: number | null = null
  if (conPeso && e.cargaSugerida !== null) {
    // Llega un poco por encima de la carga que sugirió el entrenador al armar
    // la rutina, empezando cerca del 72 % de esa marca.
    const meta = e.cargaSugerida * 1.08
    carga = redondearCarga(meta * (0.72 + 0.28 * f) * (descarga ? 0.9 : 1))
  }
  let cantidad: number
  if (medida === 'tiempo') {
    const objetivo = e.duracionSegundos ?? e.repeticionesMax
    cantidad = conPeso ? objetivo : Math.round((objetivo * (0.65 + 0.35 * f)) / 5) * 5
  } else if (!conPeso && e.repeticionesMax > e.repeticionesMin + 1) {
    // Sin carga, lo que progresa son las repeticiones.
    cantidad = Math.round(e.repeticionesMin - 2 + (e.repeticionesMax - e.repeticionesMin + 2) * f)
  } else {
    cantidad = e.repeticionesMin + Math.floor(r() * (e.repeticionesMax - e.repeticionesMin + 1))
  }
  return { carga, cantidad: Math.max(1, cantidad) }
}

function sesionDe(a: AsignacionRutina, diaId: string, fecha: Date, inicio: Date, totalSemanas: number): SesionActiva {
  const iso = aFechaISO(fecha)
  const dia = a.plantilla.dias.find((d) => d.id === diaId)!
  const r = azar(semillaDe(`${iso}|${diaId}`))
  const semana = Math.floor((fecha.getTime() - inicio.getTime()) / (7 * 86_400_000))
  let n = 0
  const comienzo = new Date(fecha)
  comienzo.setHours(18, Math.floor(r() * 50), 0, 0)
  const sesion = crearSesion({
    id: `demo-sesion-${iso}-${diaId}`,
    clienteId: CLIENTE_DEMO.id,
    asignacionId: a.id,
    diaId,
    rutina: dia.nombre,
    programa: a.plantilla.nombre,
    fecha: iso,
    ejercicios: dia.ejercicios,
    ahora: comienzo,
    nuevoId: () => `demo-serie-${iso}-${diaId}-${++n}`,
  })
  let minuto = 4
  sesion.ejercicios.forEach((e, i) => {
    const asignado = dia.ejercicios.find((x) => x.id === e.ejercicioAsignadoId)!
    const { carga, cantidad } = valoresDe(asignado, semana, totalSemanas, r)
    const sinUltima = r() < 0.06 && e.series.length > 2
    e.series.forEach((s, j) => {
      if (sinUltima && j === e.series.length - 1) return
      minuto += 1 + Math.round(e.descansoSegundos / 60)
      s.estado = 'completada'
      s.carga = carga
      // A veces la última serie sale con una repetición menos.
      s.cantidad = e.medida === 'tiempo' ? cantidad : Math.max(1, cantidad - (j === e.series.length - 1 && r() < 0.35 ? 1 : 0))
      s.completadaEn = new Date(comienzo.getTime() + minuto * 60_000).toISOString()
    })
    sesion.ejercicioActual = i
  })
  const fin = new Date(comienzo.getTime() + (minuto + 2) * 60_000).toISOString()
  return {
    ...sesion,
    estado: 'completada',
    finalizadaEn: fin,
    actualizadaEn: fin,
  }
}

const cache = new Map<string, SesionActiva[]>()

/** Sesiones completadas desde el inicio de las rutinas hasta ayer. */
export function historialDemo(hoy: Date, asignaciones: readonly AsignacionRutina[] = ASIGNACIONES_DEMO): SesionActiva[] {
  const hoyISO = aFechaISO(hoy)
  const clave = `${hoyISO}|${asignaciones.map((a) => a.id).join(',')}`
  const guardado = cache.get(clave)
  if (guardado) return guardado

  const inicioISO = asignaciones.map((a) => a.fechaInicio).sort()[0]
  if (!inicioISO) return []
  const inicio = desdeFechaISO(inicioISO)
  const totalSemanas = Math.max(1, Math.round((hoy.getTime() - inicio.getTime()) / (7 * 86_400_000)))
  const lunesActual = lunesDe(hoy)
  const sesiones: SesionActiva[] = []

  // La historia sale del calendario de cada rutina, también de las que van en
  // orden: el socio de la demo venía lunes, miércoles y viernes.
  const conCalendario = asignaciones.map((a) => ({ ...a, seguimiento: 'dias_fijos' as const }))
  for (let f = inicio; aFechaISO(f) < hoyISO; f = sumarDias(f, 1)) {
    const toca = programadaEn(conCalendario, f, hoyISO)
    if (!toca) continue
    const iso = aFechaISO(f)
    const semana = Math.floor((f.getTime() - inicio.getTime()) / (7 * 86_400_000))
    const estaSemana = f >= lunesActual
    if (!estaSemana) {
      if (VACACIONES.includes(semana)) continue
      if (azar(semillaDe(`falta|${iso}`))() < 0.07) continue
    }
    const a = asignaciones.find((x) => x.id === toca.asignacionId)!
    sesiones.push(sesionDe(a, toca.diaId, f, inicio, totalSemanas))
  }
  cache.set(clave, sesiones)
  return sesiones
}
