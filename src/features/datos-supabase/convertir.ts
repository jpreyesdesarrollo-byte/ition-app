import type { AsignacionRutina, DiaSemana, Id } from '@/domain/modelos'
import type { EjercicioSesion, SesionActiva, Sensacion } from '@/domain/sesion-activa'
import type { EjercicioBiblioteca } from '@/features/biblioteca/modelos'
import { esSuelto, idDeSuelto, plantillaDeCatalogo, type Catalogo, type ItemCatalogoEjercicio } from '@/features/catalogo/convertir'
import type { DatosSocio } from '@/features/socio/repositorio'

/**
 * Traducción entre lo que devuelve la base de ITION (mi_app, mis_sesiones) y
 * los modelos de la app, y de una sesión del celular a lo que pide
 * registrar_mi_sesion. Funciones puras: se prueban sin red.
 */

export interface MiApp {
  gimnasio: string
  socio: { id: Id; nombre: string; apellido: string | null; numero: number | string | null; estado: string; entrenador: string | null }
  plan: { nombre: string | null; vence: string | null; estado: string } | null
  rutina: {
    id: Id
    asignacion_id: Id
    desde: string
    hasta: string | null
    nombre: string
    objetivo: string | null
    nivel: string
    minutos: number | null
    notas: string | null
    elegida_por_socio: boolean
    seguimiento?: 'orden' | 'dias_fijos' | undefined
    dias: { semana: number; dia: number; nombre: string | null; dia_semana?: number | null; items: ItemCatalogoEjercicio[] }[]
  } | null
  qr: { disponible: boolean; motivo: string | null } | null
  catalogo: Catalogo | null
  ejercicios: EjercicioBiblioteca[] | null
}

/** La rutina vigente del socio como asignación de la app (mismos ids de día que el catálogo). */
export function asignacionDeMiApp(r: NonNullable<MiApp['rutina']>, clienteId: Id): AsignacionRutina {
  const plantilla = plantillaDeCatalogo({
    id: r.id,
    nombre: r.nombre,
    objetivo: r.objetivo,
    nivel: r.nivel,
    minutos: r.minutos,
    notas: r.notas,
    dias: r.dias.map((d) => ({ semana: d.semana ?? 1, dia: d.dia, nombre: d.nombre, items: d.items ?? [] })),
  })
  const seguimiento = r.elegida_por_socio ? 'orden' : (r.seguimiento ?? 'orden')
  const calendario =
    seguimiento === 'dias_fijos'
      ? r.dias
          .filter((d) => (d.semana ?? 1) === 1 && d.dia_semana != null && d.dia_semana >= 1 && d.dia_semana <= 7)
          .map((d) => ({ diaSemana: d.dia_semana as DiaSemana, diaId: `${r.id}-d${d.dia}` }))
      : []
  return {
    id: r.asignacion_id,
    clienteId,
    plantilla,
    fechaInicio: r.desde,
    fechaFin: r.hasta,
    estado: 'activa',
    calendario,
    origen: r.elegida_por_socio ? 'socio' : 'profe',
    seguimiento,
  }
}

export interface FilaSesion {
  id: Id
  clave: string | null
  at: string
  fecha: string
  minutos: number | null
  estado: 'completed' | 'partial'
  tipo: 'plan' | 'suelto'
  rutina_id: Id | null
  asignacion_id: Id | null
  semana: number | null
  dia: number | null
  dia_nombre: string | null
  rutina: string | null
  rpe: number | null
  items: { ejercicio: string; medida?: string; series?: { reps?: number | null; kg?: number | null; seg?: number | null }[] }[]
}

const RPE: Record<Sensacion, number> = { muy_facil: 2, facil: 4, moderado: 6, exigente: 8, muy_exigente: 10 }

function sensacionDeRpe(rpe: number | null): Sensacion | null {
  if (rpe == null) return null
  if (rpe <= 2) return 'muy_facil'
  if (rpe <= 4) return 'facil'
  if (rpe <= 6) return 'moderado'
  if (rpe <= 8) return 'exigente'
  return 'muy_exigente'
}

/** Una sesión guardada en la base, como la lee Progreso. Con clave, el id es el del celular. */
export function sesionDeServidor(f: FilaSesion, clienteId: Id): SesionActiva {
  const rutinaId = f.rutina_id ?? 'sin-rutina'
  const suelto = f.tipo === 'suelto'
  const fin = new Date(f.at)
  const inicio = new Date(fin.getTime() - (f.minutos ?? 0) * 60_000)
  const id = f.clave ?? f.id
  const ejercicios = (f.items ?? []).map((it, n): EjercicioSesion => {
    const medida = it.medida === 'tiempo' ? 'tiempo' : 'repeticiones'
    const series = (it.series ?? []).map((s, k) => ({
      id: `${id}-e${n + 1}-s${k + 1}`,
      numero: k + 1,
      cantidad: medida === 'tiempo' ? (s.seg ?? 0) : (s.reps ?? 0),
      carga: s.kg ?? null,
      estado: 'completada' as const,
      completadaEn: fin.toISOString(),
      editada: false,
    }))
    const cantidades = series.map((s) => s.cantidad)
    return {
      ejercicioAsignadoId: `${id}-e${n + 1}`,
      ejercicioId: it.ejercicio,
      nombre: it.ejercicio,
      claveFoto: null,
      medida,
      porLado: false,
      conPeso: series.some((s) => (s.carga ?? 0) > 0),
      unidadCarga: 'kg',
      objetivo: {
        series: series.length,
        repeticionesMin: Math.min(...cantidades, 0) || 0,
        repeticionesMax: Math.max(...cantidades, 0),
        segundos: medida === 'tiempo' ? Math.max(...cantidades, 0) : null,
      },
      descansoSegundos: 60,
      series,
    }
  })
  return {
    id,
    clienteId,
    asignacionId: suelto ? idDeSuelto(rutinaId) : (f.asignacion_id ?? `base:${rutinaId}`),
    diaId: `${rutinaId}-d${suelto ? 1 : (f.dia ?? 1)}`,
    rutina: f.dia_nombre ?? f.rutina ?? 'Entrenamiento',
    programa: f.rutina ?? '',
    fecha: f.fecha,
    iniciadaEn: inicio.toISOString(),
    finalizadaEn: fin.toISOString(),
    ejercicioActual: 0,
    pausada: false,
    pausadaDesde: null,
    tiempoPausadoMs: 0,
    descanso: null,
    estado: 'completada',
    ejercicios,
    sensacion: sensacionDeRpe(f.rpe),
    version: 0,
    actualizadaEn: fin.toISOString(),
    sincronizada: true,
  }
}

const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Lo que pide registrar_mi_sesion (0013, 0027 y 0051 del panel). Solo viajan las series hechas. */
export function datosParaRegistrar(s: SesionActiva) {
  const suelto = esSuelto(s.asignacionId) ? s.asignacionId.slice('suelto:'.length) : null
  const dia = /-d(\d+)$/.exec(s.diaId)
  const fin = s.finalizadaEn ?? s.actualizadaEn
  const ms = new Date(fin).getTime() - new Date(s.iniciadaEn).getTime() - (s.tiempoPausadoMs ?? 0)
  const todas = s.ejercicios.every((e) => e.series.every((x) => x.estado === 'completada'))
  const items = s.ejercicios
    .map((e) => ({
      ejercicio: e.nombre.slice(0, 120),
      medida: e.medida,
      series: e.series
        .filter((x) => x.estado === 'completada')
        .slice(0, 20)
        .map((x) => {
          const kg = x.carga == null ? null : entre(x.carga, 0, 500)
          return e.medida === 'tiempo' ? { reps: 0, kg, seg: Math.max(0, x.cantidad) } : { reps: entre(x.cantidad, 0, 200), kg }
        }),
    }))
    .filter((e) => e.series.length > 0)
    .slice(0, 40)
  return {
    clave: s.id,
    fecha: new Date(fin).toISOString(),
    estado: todas ? ('completed' as const) : ('partial' as const),
    minutos: entre(Math.round(ms / 60_000), 1, 300),
    rpe: s.sensacion ? RPE[s.sensacion] : null,
    semana: suelto ? null : 1,
    dia: suelto ? null : dia ? Number(dia[1]) : null,
    dia_nombre: s.rutina.slice(0, 80),
    items,
    ...(suelto ? { suelto } : {}),
  }
}

/** Nombre, plan, profe y cuota del socio. */
export function datosDelSocio(mi: MiApp): DatosSocio {
  const nombre = [mi.socio.nombre, mi.socio.apellido].filter(Boolean).join(' ').trim()
  return {
    nombre,
    numero: mi.socio.numero == null ? null : String(mi.socio.numero),
    plan: mi.plan?.nombre ?? null,
    entrenador: mi.socio.entrenador ?? null,
    cuotaVence: mi.plan?.vence ?? null,
    activo: mi.socio.estado === 'active',
    qrDisponible: mi.qr?.disponible ?? false,
    motivoQr: mi.qr?.motivo ?? null,
  }
}
