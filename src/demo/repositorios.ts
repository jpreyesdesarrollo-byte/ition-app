import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido, type RepositorioHibrido } from '@/features/hibrido/repositorio'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones, type AlmacenSesiones } from '@/features/sesiones/almacen-local'
import { aFechaISO } from '@/lib/fechas'
import type { Catalogo } from '@/features/catalogo/convertir'
import catalogoJson from './catalogo.json'
import ejerciciosJson from './ejercicios.json'
import type { EjercicioBiblioteca } from '@/features/biblioteca/modelos'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from './datos'
import { asignacionPropia, guardarPlanPropio, leerPlanPropio } from './plan-propio'
import { ENTRENADOR_DEMO_ID, movimientosGeneralesDemo, OTROS_CLIENTES_DEMO, PERFIL_ENTRENADOR_DEMO, sembrarHibridoDemo } from './hibrido'
import { historialDemo } from './historial'
import { codigoQrDemo, ventanaQr } from '@/domain/acceso'
import { cuotaDeLaDemo, SOCIO_DEMO } from './socio'

/**
 * Repositorios del modo demostración: leen los datos ficticios en memoria.
 * No hay red ni servidor. Lo que se entrena sí queda guardado en el
 * dispositivo (IndexedDB), igual que en la app real.
 */
export function crearRepositoriosDemo(
  opciones: {
    hoy?: () => Date
    sinAsignaciones?: boolean
    sinHistorial?: boolean
    sesionesLocales?: AlmacenSesiones
    hibrido?: RepositorioHibrido
    /** Sin la sesión híbrida de ejemplo (para revisar los estados vacíos). */
    sinHibrido?: boolean
    /** Un socio sin profe ni rutina: elige un plan del catálogo. */
    sinRutina?: boolean
    /** La rutina del profe en días fijos (lunes, miércoles y viernes) en vez de en orden. */
    diasFijos?: boolean
    /** Otro catálogo (pruebas): por defecto, el copiado del panel. */
    catalogo?: Catalogo
  } = {},
): Repositorios {
  const hoy = opciones.hoy ?? (() => new Date())
  const asignaciones = opciones.sinAsignaciones || opciones.sinRutina
    ? []
    : opciones.diasFijos ? ASIGNACIONES_DEMO.map((x) => (x.seguimiento ? { ...x, seguimiento: 'dias_fijos' as const } : x)) : ASIGNACIONES_DEMO
  const catalogo = opciones.catalogo ?? (catalogoJson as Catalogo)
  const propia = (clienteId: string) => {
    const p = leerPlanPropio(clienteId)
    const item = p && (p.plan ?? catalogo.planes.find((x) => x.id === p.planId))
    return p && item ? [asignacionPropia(item, clienteId, p.desde)] : []
  }
  // Sin historial: un alumno que recién empieza (la rutina arranca hoy).
  const asignacionesDelAlumno = opciones.sinHistorial ? asignaciones.map((a) => ({ ...a, fechaInicio: aFechaISO(hoy()) })) : asignaciones
  const historial = (clienteId: string, desde: string, hasta: string) =>
    clienteId !== CLIENTE_DEMO.id || opciones.sinHistorial || opciones.sinRutina
      ? []
      : historialDemo(hoy(), asignaciones).filter((s) => s.fecha >= desde && s.fecha <= hasta)

  const generales = movimientosGeneralesDemo()
  return {
    sesionesLocales: opciones.sesionesLocales ?? crearAlmacenSesiones(),
    hibrido:
      opciones.hibrido ??
      crearRepositorioHibrido({
        movimientos: async () => [...MOVIMIENTOS_HIBRIDOS, ...generales],
        entrenadorDelPerfil: async (perfilId) => (perfilId === PERFIL_ENTRENADOR_DEMO.usuarioId ? ENTRENADOR_DEMO_ID : null),
        clientesDelEntrenador: async (entrenadorId) => (entrenadorId === ENTRENADOR_DEMO_ID ? [CLIENTE_DEMO, ...OTROS_CLIENTES_DEMO] : []),
        ...(opciones.sinHibrido || opciones.sinHistorial || opciones.sinRutina ? {} : { preparar: (repo: RepositorioHibrido) => sembrarHibridoDemo(repo, hoy()) }),
      }),
    clientes: {
      async clienteDelPerfil(perfilId) {
        return perfilId === CLIENTE_DEMO.perfilId ? CLIENTE_DEMO : null
      },
    },
    asignaciones: {
      async delCliente(clienteId) {
        const delProfe = asignacionesDelAlumno.filter((a) => a.clienteId === clienteId)
        return delProfe.length ? delProfe : propia(clienteId)
      },
    },
    catalogo: {
      async catalogo() {
        return catalogo
      },
      async elegirPlan(clienteId, planId) {
        if (asignacionesDelAlumno.some((a) => a.clienteId === clienteId)) throw new Error('Tu profe ya te armó una rutina.')
        const plan = catalogo.planes.find((p) => p.id === planId)
        if (!plan) throw new Error('Ese plan no está disponible.')
        // El mismo plan que ya tiene: no se reinicia.
        if (leerPlanPropio(clienteId)?.planId === planId) return
        guardarPlanPropio(clienteId, plan, aFechaISO(hoy()))
      },
      async ejercicios() {
        return ejerciciosJson as EjercicioBiblioteca[]
      },
    },
    socio: {
      async datos() {
        const sinRutina = opciones.sinRutina
        return {
          nombre: CLIENTE_DEMO.nombre,
          numero: SOCIO_DEMO.numero,
          plan: SOCIO_DEMO.plan,
          entrenador: sinRutina ? null : SOCIO_DEMO.entrenador,
          cuotaVence: cuotaDeLaDemo(hoy()),
          activo: true,
          qrDisponible: true,
          motivoQr: null,
        }
      },
      async codigoQr() {
        const { ventana, segundosRestantes } = ventanaQr(hoy().getTime())
        return { codigo: codigoQrDemo('demo-0173', ventana), venceEnSegundos: segundosRestantes }
      },
    },
    sesiones: {
      // Las fechas completadas salen del mismo historial ficticio que usa Progreso.
      async fechasCompletadas(clienteId, desde, hasta) {
        return [...new Set(historial(clienteId, desde, hasta).map((s) => s.fecha))]
      },
      async historial(clienteId, desde, hasta) {
        return historial(clienteId, desde, hasta)
      },
      // La demo no simula sesiones empezadas: el estado «en curso» aparece
      // cuando exista el registro real de entrenamientos.
      async fechasEnCurso() {
        return []
      },
    },
  }
}
