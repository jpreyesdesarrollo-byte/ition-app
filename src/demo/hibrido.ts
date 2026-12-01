import { aplicarEjecucion, crearEjecucion, type EjecucionHibrida } from '@/domain/hibrido/ejecucion'
import type { AsignacionHibrida, Bloque, MovimientoBiblioteca, SesionPlanificada } from '@/domain/hibrido/modelos'
import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { conBloques, nuevoPlan, plantillaSimulacion } from '@/domain/hibrido/plan'
import type { Cliente } from '@/domain/modelos'
import { lunesDe } from '@/domain/semana'
import type { RepositorioHibrido } from '@/features/hibrido/repositorio'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from './datos'
import { EJERCICIOS_CON_VIDEO } from '@/features/imagenes/ejercicios-con-video'

/**
 * DATOS DE DEMOSTRACIÓN del entrenamiento por bloques. Ficticios. Se
 * siembran una sola vez en el dispositivo (IndexedDB) con ids fijos: lo que
 * se edite o se entrene después queda guardado y no se pisa.
 */

export const PERFIL_ENTRENADOR_DEMO = {
  usuarioId: 'demo-perfil-entrenador',
  nombre: 'Sofía Rivas',
  foto: null,
  rol: 'entrenador',
} as const

export const ENTRENADOR_DEMO_ID = CLIENTE_DEMO.entrenadorId

/** Otros alumnos del entrenador (sin cuenta en la app todavía). */
export const OTROS_CLIENTES_DEMO: Cliente[] = [
  { id: '6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a02', entrenadorId: ENTRENADOR_DEMO_ID, perfilId: null, nombre: 'Valentina Costa', objetivo: 'Preparar su primera carrera híbrida.' },
  { id: '6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a03', entrenadorId: ENTRENADOR_DEMO_ID, perfilId: null, nombre: 'Diego Ferreira', objetivo: 'Mejorar la resistencia sin perder fuerza.' },
]

/** Ejercicios generales: los de las rutinas de la demo y los que ya tienen video, como movimientos de la biblioteca. */
export function movimientosGeneralesDemo(): MovimientoBiblioteca[] {
  const vistos = new Map<string, MovimientoBiblioteca>()
  for (const a of ASIGNACIONES_DEMO)
    for (const d of a.plantilla.dias)
      for (const e of d.ejercicios) {
        if (vistos.has(e.ejercicio.nombre)) continue
        vistos.set(e.ejercicio.nombre, {
          id: `gen-${e.ejercicio.id}`,
          nombre: e.ejercicio.nombre,
          tipo: d.categoria === 'movilidad' ? 'movilidad' : 'fuerza',
          unidad: e.medida === 'tiempo' ? 'segundos' : 'repeticiones',
          equipamiento: e.conPeso === false ? ['Sin equipamiento'] : ['Peso libre'],
          conCarga: e.conPeso !== false,
          claveFoto: e.ejercicio.claveFoto ?? null,
          origen: 'general',
        })
      }
  for (const e of EJERCICIOS_CON_VIDEO) {
    if (vistos.has(e.nombre)) continue
    vistos.set(e.nombre, {
      id: `gen-video-${e.clave}`,
      nombre: e.nombre,
      tipo: e.tipo,
      unidad: e.unidad,
      equipamiento: e.equipamiento,
      conCarga: e.conCarga,
      claveFoto: e.clave,
      origen: 'general',
    })
  }
  return [...vistos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

const ID = {
  conditioning: 'demo-hx-plan-conditioning',
  simulacion: 'demo-hx-plantilla-simulacion',
  remo: 'demo-hx-plan-remo',
}

function conditioning(ahora: Date, goblet: MovimientoBiblioteca | undefined): SesionPlanificada {
  const bloques: Bloque[] = [
    {
      id: 'demo-hx-b1',
      orden: 1,
      titulo: 'Calentamiento',
      tipo: 'warmup',
      descripcion: '8 min de trote suave + movilidad',
      duracionMinutos: 10,
      pasos: [
        { id: 'demo-hx-p1', movimientoId: 'hx-trote-suave', nombre: 'Trote suave', orden: 1, objetivo: { segundos: 480 } },
        { id: 'demo-hx-p2', movimientoId: 'hx-movilidad', nombre: 'Movilidad', orden: 2, objetivo: { segundos: 120 } },
      ],
    },
    {
      id: 'demo-hx-b2',
      orden: 2,
      titulo: 'Circuito principal',
      tipo: 'circuit',
      rondas: 4,
      descansoEntreRondasSegundos: 90,
      descansoTrasUltimaRonda: false,
      destacado: true,
      pasos: [
        { id: 'demo-hx-p3', movimientoId: 'hx-carrera', nombre: 'Carrera', orden: 1, objetivo: { metros: 500 } },
        { id: 'demo-hx-p4', movimientoId: 'hx-skierg', nombre: 'SkiErg', orden: 2, objetivo: { metros: 250 } },
        { id: 'demo-hx-p5', movimientoId: 'hx-wall-balls', nombre: 'Wall Balls', orden: 3, objetivo: { repeticiones: 20, cargaKg: 6 } },
      ],
    },
    {
      id: 'demo-hx-b3',
      orden: 3,
      titulo: 'Fuerza complementaria',
      tipo: 'strength',
      notas: 'Técnica antes que carga.',
      pasos: [
        {
          id: 'demo-hx-p6',
          movimientoId: goblet?.id ?? 'gen-sentadilla-goblet',
          nombre: 'Sentadilla goblet',
          orden: 1,
          objetivo: { series: 3, repeticiones: 12, cargaKg: 20 },
          descansoSegundos: 60,
        },
      ],
    },
    {
      id: 'demo-hx-b4',
      orden: 4,
      titulo: 'Vuelta a la calma',
      tipo: 'cooldown',
      descripcion: 'Caminata + movilidad suave',
      duracionMinutos: 5,
      pasos: [
        { id: 'demo-hx-p7', movimientoId: 'hx-caminata', nombre: 'Caminata', orden: 1, objetivo: { segundos: 180 } },
        { id: 'demo-hx-p8', movimientoId: 'hx-movilidad', nombre: 'Movilidad', orden: 2, objetivo: { segundos: 120 } },
      ],
    },
  ]
  return {
    ...conBloques(nuevoPlan({ id: ID.conditioning, entrenadorId: ENTRENADOR_DEMO_ID, modalidad: 'mixed', ahora }), bloques),
    titulo: 'HYROX Conditioning',
    subtitulo: 'Preparación HYROX',
    foco: 'Resistencia + fuerza',
    nivel: 'intermedio',
    instrucciones: 'Ritmo sostenido en el circuito: que la cuarta ronda salga parecida a la primera.',
    estado: 'lista',
  }
}

function intervalosRemo(ahora: Date): SesionPlanificada {
  return {
    ...conBloques(nuevoPlan({ id: ID.remo, entrenadorId: ENTRENADOR_DEMO_ID, modalidad: 'hybrid', ahora }), [
      {
        id: 'demo-hx-r1',
        orden: 1,
        titulo: 'Calentamiento',
        tipo: 'warmup',
        descripcion: 'Remo suave',
        duracionMinutos: 8,
        pasos: [{ id: 'demo-hx-r1p', movimientoId: 'hx-remo', nombre: 'Remo ergómetro', orden: 1, objetivo: { segundos: 480 } }],
      },
      {
        id: 'demo-hx-r2',
        orden: 2,
        titulo: 'Intervalos en remo',
        tipo: 'intervals',
        destacado: true,
        intervalo: { trabajoSegundos: 60, recuperacionSegundos: 60, repeticiones: 8, porDistanciaMetros: null },
        pasos: [{ id: 'demo-hx-r2p', movimientoId: 'hx-remo', nombre: 'Remo ergómetro', orden: 1, objetivo: { ritmo: '2:00 /500 m' } }],
      },
    ]),
    titulo: 'Intervalos en remo',
    subtitulo: 'Preparación HYROX',
    foco: 'Potencia aeróbica',
    nivel: 'intermedio',
    estado: 'lista',
  }
}

/** Una ejecución pasada, armada con las mismas reglas que una real. */
function ejecucionPasada(plan: SesionPlanificada, asignacion: AsignacionHibrida, movimientos: MovimientoBiblioteca[], fecha: Date, ritmo: number): EjecucionHibrida {
  const inicio = new Date(fecha)
  inicio.setHours(19, 0, 0, 0)
  let t = inicio.getTime()
  let e = crearEjecucion({ id: `${asignacion.id}-ejecucion`, clienteId: asignacion.clienteId, asignacionId: asignacion.id, fecha: asignacion.fecha, plan, movimientos, ahora: inicio })
  for (let guardia = 0; guardia < 200 && e.estado === 'en_curso'; guardia++) {
    const item = e.items[e.indiceActual]
    if (!item || e.resultados[item.clave]) break
    if (item.tipo === 'descanso') {
      t += item.segundos * 1000
      e = aplicarEjecucion(e, { tipo: 'descanso.terminar', salteado: false }, new Date(t))
      continue
    }
    const o = item.tipo === 'paso' ? item.objetivo : {}
    const segundos = item.tipo === 'paso' ? Math.round((o.segundos ?? (o.metros ? o.metros * 0.3 : (o.repeticiones ?? 10) * 3)) * ritmo) : item.segundos
    t += segundos * 1000
    e = aplicarEjecucion(e, { tipo: 'item.completar', resultado: { segundos } }, new Date(t))
  }
  e = aplicarEjecucion(e, { tipo: 'sesion.finalizar' }, new Date(t + 60_000))
  return aplicarEjecucion(e, { tipo: 'sesion.cierre', rpe: ritmo > 1 ? 8 : 7, notas: null }, new Date(t + 120_000))
}

/** Siembra la demostración la primera vez (ids fijos: nunca se duplica ni se pisa). */
export async function sembrarHibridoDemo(repo: RepositorioHibrido, hoy: Date) {
  if (await repo.plan(ID.conditioning)) return
  const ahora = new Date(hoy)
  const generales = movimientosGeneralesDemo()
  const movimientos = [...MOVIMIENTOS_HIBRIDOS, ...generales]
  const goblet = generales.find((m) => m.nombre === 'Sentadilla goblet')
  const plan = conditioning(ahora, goblet)
  const remo = intervalosRemo(ahora)
  let n = 0
  const simulacion = { ...plantillaSimulacion({ id: ID.simulacion, entrenadorId: ENTRENADOR_DEMO_ID, nuevoId: () => `demo-hx-sim-${++n}`, ahora }), estado: 'lista' as const }
  await repo.guardarPlan(plan)
  await repo.guardarPlan(remo)
  await repo.guardarPlan(simulacion)

  // Jueves de esta semana (el ejemplo de la referencia), el sábado siguiente (todavía no disponible)
  // y los dos jueves anteriores, ya entrenados.
  const lunes = lunesDe(hoy)
  const fecha = (dias: number) => aFechaISO(sumarDias(lunes, dias))
  const creada = ahora.toISOString()
  const asignar = (id: string, planId: string, f: string): AsignacionHibrida => ({
    id,
    planId,
    clienteId: CLIENTE_DEMO.id,
    entrenadorId: ENTRENADOR_DEMO_ID,
    fecha: f,
    estado: 'programada',
    creadaEn: creada,
  })
  const asignaciones = [
    asignar('demo-hx-asig-1', plan.id, fecha(-11)),
    asignar('demo-hx-asig-2', plan.id, fecha(-4)),
    asignar('demo-hx-asig-3', plan.id, fecha(3)),
    asignar('demo-hx-asig-4', remo.id, fecha(5)),
  ]
  await repo.guardarAsignaciones(asignaciones)
  await repo.guardarEjecucion(ejecucionPasada(plan, asignaciones[0]!, movimientos, sumarDias(lunes, -11), 1.08))
  await repo.guardarEjecucion(ejecucionPasada(plan, asignaciones[1]!, movimientos, sumarDias(lunes, -4), 1))
  await repo.guardarFichaCompetitiva({
    clienteId: CLIENTE_DEMO.id,
    objetivo: 'Completar su primera carrera híbrida',
    fechaPrevista: aFechaISO(sumarDias(lunes, 7 * 14)),
    nivel: 'intermedio',
    division: null,
    notas: null,
    actualizadaEn: creada,
  })
}
