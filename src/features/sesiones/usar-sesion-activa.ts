import * as React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { AsignacionRutina, DiaEntrenamiento, Id } from '@/domain/modelos'
import {
  aplicar,
  crearSesion,
  SesionNoDisponible,
  sesionDisponible,
  sugerenciasDeSesion,
  ultimaCompletada,
  type AccionSesion,
  type SesionActiva,
} from '@/domain/sesion-activa'
import { aFechaISO, desdeFechaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import { nuevoId } from '@/lib/ids'
import { useRepositorios } from '../repositorios'
import type { AlmacenSesiones } from './almacen-local'
import type { RepositorioSesiones } from './repositorio'

interface Parametros {
  clienteId: Id | undefined
  asignacion: AsignacionRutina | undefined
  dia: DiaEntrenamiento | undefined
  fecha: FechaISO
}

export type EstadoCarga = { tipo: 'cargando' } | { tipo: 'lista'; sesion: SesionActiva } | { tipo: 'error'; mensaje: string }

/** Evita crear dos sesiones si la pantalla se monta dos veces seguidas. */
const enPreparacion = new Map<string, Promise<SesionActiva>>()

interface Datos {
  clienteId: Id
  asignacion: AsignacionRutina
  dia: DiaEntrenamiento
  fecha: FechaISO
}

/**
 * Para sugerir valores: la última sesión completada de ese día de rutina,
 * la de este dispositivo o la del historial (la más nueva). Sin conexión,
 * alcanza con la local.
 */
async function sugerenciasPara(almacen: AlmacenSesiones, remoto: RepositorioSesiones, clienteId: Id, diaId: Id, fecha: FechaISO) {
  const desde = aFechaISO(sumarDias(desdeFechaISO(fecha), -180))
  const [local, remotas] = await Promise.all([
    almacen.ultimaCompletada(clienteId, diaId),
    remoto.historial(clienteId, desde, fecha).catch(() => [] as SesionActiva[]),
  ])
  const candidatas = [...remotas.filter((s) => s.diaId === diaId), ...(local ? [local] : [])]
  return sugerenciasDeSesion(ultimaCompletada(candidatas))
}

async function crearORecuperar(almacen: AlmacenSesiones, remoto: RepositorioSesiones, p: Datos): Promise<SesionActiva> {
  const { clienteId, asignacion, dia, fecha } = p
  // Ni se crea ni se retoma una sesión de un día que todavía no llegó.
  if (!sesionDisponible(fecha, aFechaISO(new Date()))) throw new SesionNoDisponible(fecha)
  const existente = await almacen.enCurso(clienteId, asignacion.id, dia.id, fecha)
  if (existente) return existente
  // Si ese entrenamiento ya se registró en esa fecha, no se abre otro encima.
  const terminada = (await almacen.entreFechas(clienteId, fecha, fecha)).find(
    (s) => s.asignacionId === asignacion.id && s.diaId === dia.id && s.estado === 'completada',
  )
  if (terminada) return terminada
  const sesion = crearSesion({
    id: nuevoId(),
    clienteId,
    asignacionId: asignacion.id,
    diaId: dia.id,
    rutina: dia.nombre,
    programa: asignacion.plantilla.nombre,
    fecha,
    ejercicios: dia.ejercicios,
    ahora: new Date(),
    nuevoId,
    sugerencias: await sugerenciasPara(almacen, remoto, clienteId, dia.id, fecha),
  })
  await almacen.guardar(sesion)
  return sesion
}

/**
 * Crea o recupera la sesión en curso de ese día de entrenamiento en esa
 * fecha. Cada acción se aplica con el dominio y se guarda en el dispositivo
 * antes de seguir: una recarga o un cierre no pierde nada.
 */
export function useSesionActiva({ clienteId, asignacion, dia, fecha }: Parametros) {
  const { sesionesLocales, sesiones } = useRepositorios()
  const queryClient = useQueryClient()
  const [estado, setEstado] = React.useState<EstadoCarga>({ tipo: 'cargando' })
  const actual = React.useRef<SesionActiva | null>(null)
  const guardado = React.useRef<Promise<void>>(Promise.resolve())

  React.useEffect(() => {
    if (!clienteId || !asignacion || !dia) return
    let vigente = true
    const clave = [clienteId, asignacion.id, dia.id, fecha].join('|')
    let promesa = enPreparacion.get(clave)
    if (!promesa) {
      promesa = crearORecuperar(sesionesLocales, sesiones, {
        clienteId,
        asignacion,
        dia,
        fecha,
      }).finally(() => enPreparacion.delete(clave))
      enPreparacion.set(clave, promesa)
    }
    promesa.then(
      (s) => {
        if (!vigente) return
        actual.current = s
        setEstado({ tipo: 'lista', sesion: s })
        void queryClient.invalidateQueries({ queryKey: ['sesiones'] })
      },
      (e: unknown) =>
        vigente &&
        setEstado({
          tipo: 'error',
          mensaje: e instanceof Error ? e.message : 'No se pudo abrir el entrenamiento.',
        }),
    )
    return () => {
      vigente = false
    }
  }, [clienteId, asignacion, dia, fecha, sesionesLocales, sesiones, queryClient])

  const despachar = React.useCallback(
    (accion: AccionSesion) => {
      const previa = actual.current
      if (!previa) return
      const siguiente = aplicar(previa, accion, new Date())
      if (siguiente === previa) return
      actual.current = siguiente
      setEstado({ tipo: 'lista', sesion: siguiente })
      guardado.current = guardado.current
        .then(() => sesionesLocales.guardar(siguiente))
        .then(() => {
          if (siguiente.estado !== previa.estado) void queryClient.invalidateQueries({ queryKey: ['sesiones'] })
        })
        .catch(() =>
          setEstado({
            tipo: 'error',
            mensaje: 'No se pudo guardar en el dispositivo. Revisá el espacio disponible.',
          }),
        )
    },
    [sesionesLocales, queryClient],
  )

  /** Espera a que todo lo pendiente quede guardado (por ejemplo, antes de salir). */
  const esperarGuardado = React.useCallback(() => guardado.current, [])

  return { estado, despachar, esperarGuardado }
}
