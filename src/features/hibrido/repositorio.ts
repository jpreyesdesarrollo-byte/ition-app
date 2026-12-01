import { abrirBaseLocal, type BaseLocal } from '@/core/almacen/indexeddb'
import type { EjecucionHibrida } from '@/domain/hibrido/ejecucion'
import type { AsignacionHibrida, FichaCompetitiva, MovimientoBiblioteca, SesionPlanificada } from '@/domain/hibrido/modelos'
import { leerPlan } from '@/domain/hibrido/plan'
import type { Cliente, Id } from '@/domain/modelos'
import type { FechaISO } from '@/lib/fechas'

/**
 * Datos del entrenamiento por bloques: sesiones planificadas y plantillas,
 * asignaciones a alumnos, ejecuciones y objetivos competitivos.
 *
 * Hoy se guardan en el dispositivo (IndexedDB), igual que las sesiones
 * tradicionales: sobreviven a recargas y a la falta de conexión. Con el
 * proyecto de Supabase, la misma interfaz se implementa contra las tablas
 * de `supabase/migrations/20261126000001_entrenamiento_hibrido.sql` y el
 * sincronizador envía lo que tenga `sincronizada: false`. Mientras tanto,
 * la app no simula ninguna sincronización.
 */
export interface RepositorioHibrido {
  /** Biblioteca: movimientos híbridos de la plataforma + ejercicios generales. */
  biblioteca(): Promise<MovimientoBiblioteca[]>
  /** El entrenador vinculado a un perfil (null si el perfil no es de un entrenador). */
  entrenadorDelPerfil(perfilId: Id): Promise<Id | null>
  clientesDelEntrenador(entrenadorId: Id): Promise<Cliente[]>

  planesDelEntrenador(entrenadorId: Id): Promise<SesionPlanificada[]>
  plan(id: Id): Promise<SesionPlanificada | null>
  guardarPlan(plan: SesionPlanificada): Promise<void>
  borrarPlan(id: Id): Promise<void>

  asignacionesDelEntrenador(entrenadorId: Id): Promise<AsignacionHibrida[]>
  asignacionesDelCliente(clienteId: Id): Promise<AsignacionHibrida[]>
  asignacion(id: Id): Promise<AsignacionHibrida | null>
  guardarAsignaciones(asignaciones: AsignacionHibrida[]): Promise<void>

  ejecucion(id: Id): Promise<EjecucionHibrida | null>
  ejecucionesDelCliente(clienteId: Id): Promise<EjecucionHibrida[]>
  ejecucionesDeAsignacion(asignacionId: Id): Promise<EjecucionHibrida[]>
  guardarEjecucion(e: EjecucionHibrida): Promise<void>

  fichaCompetitiva(clienteId: Id): Promise<FichaCompetitiva | null>
  guardarFichaCompetitiva(f: FichaCompetitiva): Promise<void>
}

const PLANES = 'planes'
const ASIGNACIONES = 'asignaciones'
const EJECUCIONES = 'ejecuciones'
const FICHAS = 'fichas'

/** Base propia (no la de las sesiones tradicionales): sumarla no toca los datos que ya existen. */
export function abrirBaseHibrida(): BaseLocal {
  return abrirBaseLocal('ition-hibrido', 1, [
    { nombre: PLANES, clave: 'id', indices: [{ nombre: 'porEntrenador', clave: 'entrenadorId' }] },
    {
      nombre: ASIGNACIONES,
      clave: 'id',
      indices: [
        { nombre: 'porCliente', clave: 'clienteId' },
        { nombre: 'porEntrenador', clave: 'entrenadorId' },
      ],
    },
    {
      nombre: EJECUCIONES,
      clave: 'id',
      indices: [
        { nombre: 'porCliente', clave: 'clienteId' },
        { nombre: 'porAsignacion', clave: 'asignacionId' },
      ],
    },
    { nombre: FICHAS, clave: 'clienteId' },
  ])
}

interface Opciones {
  base?: BaseLocal
  /** Ejercicios generales de la biblioteca (los de las rutinas). */
  movimientos: () => Promise<MovimientoBiblioteca[]>
  entrenadorDelPerfil: (perfilId: Id) => Promise<Id | null>
  clientesDelEntrenador: (entrenadorId: Id) => Promise<Cliente[]>
  /** Se espera antes de cada lectura (por ejemplo, para sembrar la demostración). */
  preparar?: (repo: RepositorioHibrido) => Promise<void>
}

export function crearRepositorioHibrido(o: Opciones): RepositorioHibrido {
  const base = o.base ?? abrirBaseHibrida()
  let listo: Promise<void> | null = null
  const preparado = () => {
    if (!o.preparar) return Promise.resolve()
    listo ??= o.preparar(crudo).catch((e: unknown) => {
      listo = null
      throw e
    })
    return listo
  }
  const despues =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    async (...a: A) => {
      await preparado()
      return f(...a)
    }
  const porFecha = (a: { fecha: FechaISO }, b: { fecha: FechaISO }) => a.fecha.localeCompare(b.fecha)

  const crudo: RepositorioHibrido = {
    biblioteca: o.movimientos,
    entrenadorDelPerfil: o.entrenadorDelPerfil,
    clientesDelEntrenador: o.clientesDelEntrenador,
    async planesDelEntrenador(entrenadorId) {
      const filas = await base.porIndice<unknown>(PLANES, 'porEntrenador', entrenadorId)
      return filas
        .map(leerPlan)
        .filter((p): p is SesionPlanificada => p !== null)
        .sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))
    },
    async plan(id) {
      return leerPlan(await base.obtener<unknown>(PLANES, id))
    },
    guardarPlan: (p) => base.guardar(PLANES, p),
    borrarPlan: (id) => base.borrar(PLANES, id),
    async asignacionesDelEntrenador(entrenadorId) {
      return (await base.porIndice<AsignacionHibrida>(ASIGNACIONES, 'porEntrenador', entrenadorId)).sort(porFecha)
    },
    async asignacionesDelCliente(clienteId) {
      return (await base.porIndice<AsignacionHibrida>(ASIGNACIONES, 'porCliente', clienteId)).sort(porFecha)
    },
    asignacion: (id) => base.obtener<AsignacionHibrida>(ASIGNACIONES, id),
    async guardarAsignaciones(lista) {
      for (const a of lista) await base.guardar(ASIGNACIONES, a)
    },
    ejecucion: (id) => base.obtener<EjecucionHibrida>(EJECUCIONES, id),
    async ejecucionesDelCliente(clienteId) {
      return (await base.porIndice<EjecucionHibrida>(EJECUCIONES, 'porCliente', clienteId)).sort(porFecha)
    },
    ejecucionesDeAsignacion: (asignacionId) => base.porIndice<EjecucionHibrida>(EJECUCIONES, 'porAsignacion', asignacionId),
    guardarEjecucion: (e) => base.guardar(EJECUCIONES, e),
    fichaCompetitiva: (clienteId) => base.obtener<FichaCompetitiva>(FICHAS, clienteId),
    guardarFichaCompetitiva: (f) => base.guardar(FICHAS, f),
  }

  return {
    ...crudo,
    planesDelEntrenador: despues(crudo.planesDelEntrenador),
    plan: despues(crudo.plan),
    asignacionesDelEntrenador: despues(crudo.asignacionesDelEntrenador),
    asignacionesDelCliente: despues(crudo.asignacionesDelCliente),
    asignacion: despues(crudo.asignacion),
    ejecucion: despues(crudo.ejecucion),
    ejecucionesDelCliente: despues(crudo.ejecucionesDelCliente),
    ejecucionesDeAsignacion: despues(crudo.ejecucionesDeAsignacion),
    fichaCompetitiva: despues(crudo.fichaCompetitiva),
  }
}
