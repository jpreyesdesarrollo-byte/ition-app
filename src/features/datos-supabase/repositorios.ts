import type { SupabaseClient } from '@/core/supabase/cliente'
import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido } from '@/features/hibrido/repositorio'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { esSuelto } from '@/features/catalogo/convertir'
import { asignacionDeMiApp, datosDelSocio, sesionDeServidor, type FilaSesion, type MiApp } from './convertir'

/** Error de la base con su código (42501 sin permiso, 22023 datos rechazados). */
export class ErrorBase extends Error {
  constructor(
    mensaje: string,
    readonly code: string | undefined,
  ) {
    super(mensaje)
    this.name = 'ErrorBase'
  }
}

/** La base no tiene fechas antes de que existiera el club en el sistema. */
const PRIMER_DIA = '2020-01-01'

/**
 * Repositorios sobre la base de ITION (el mismo proyecto de Supabase que el
 * panel). Todo lo del socio sale de mi_app() en una llamada, que se reusa
 * 30 segundos; elegir un plan la vuelve a pedir. Los permisos los pone la base:
 * cada función mira la ficha vinculada a la cuenta.
 */
export function crearRepositoriosSupabase(sb: SupabaseClient): Repositorios {
  async function rpc<T>(nombre: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await sb.rpc(nombre, args)
    if (error) throw new ErrorBase(error.message, error.code)
    return data as T
  }

  let miApp: Promise<MiApp> | null = null
  let leidoEn = 0
  const leerMiApp = () => {
    if (!miApp || Date.now() - leidoEn > 30_000) {
      leidoEn = Date.now()
      miApp = rpc<MiApp>('mi_app').catch((e) => {
        miApp = null
        throw e
      })
    }
    return miApp
  }

  const historial = async (clienteId: string, desde: string, hasta: string) => {
    const filas = await rpc<FilaSesion[]>('mis_sesiones', { p_desde: desde < PRIMER_DIA ? PRIMER_DIA : desde, p_hasta: hasta })
    return filas.map((f) => sesionDeServidor(f, clienteId))
  }

  return {
    sesionesLocales: crearAlmacenSesiones(),
    // El entrenamiento por bloques todavía vive solo en el celular.
    hibrido: crearRepositorioHibrido({
      movimientos: async () => [...MOVIMIENTOS_HIBRIDOS],
      entrenadorDelPerfil: async () => null,
      clientesDelEntrenador: async () => [],
    }),
    clientes: {
      async clienteDelPerfil(perfilId) {
        const mi = await leerMiApp()
        return { id: mi.socio.id, entrenadorId: '', perfilId, nombre: datosDelSocio(mi).nombre, objetivo: mi.rutina?.objetivo ?? null }
      },
    },
    asignaciones: {
      async delCliente(clienteId) {
        const mi = await leerMiApp()
        return mi.rutina ? [asignacionDeMiApp(mi.rutina, clienteId)] : []
      },
    },
    catalogo: {
      async catalogo() {
        return (await leerMiApp()).catalogo ?? { planes: [], sueltos: [] }
      },
      async elegirPlan(_clienteId, planId) {
        try {
          await rpc('elegir_mi_plan', { p_rutina: planId })
        } finally {
          miApp = null
        }
      },
      async ejercicios() {
        return (await leerMiApp()).ejercicios ?? []
      },
    },
    socio: {
      async datos() {
        return datosDelSocio(await leerMiApp())
      },
      async codigoQr() {
        const r = await rpc<{ token: string; vence_en_segundos: number }>('mi_qr')
        return { codigo: r.token, venceEnSegundos: r.vence_en_segundos }
      },
    },
    sesiones: {
      historial,
      async fechasCompletadas(clienteId, desde, hasta) {
        const sesiones = await historial(clienteId, desde, hasta)
        return [...new Set(sesiones.filter((s) => !esSuelto(s.asignacionId)).map((s) => s.fecha))]
      },
      // La base guarda las sesiones terminadas: lo empezado vive en el celular.
      async fechasEnCurso() {
        return []
      },
      async subir(datos) {
        await rpc('registrar_mi_sesion', { p_datos: datos })
      },
    },
  }
}
