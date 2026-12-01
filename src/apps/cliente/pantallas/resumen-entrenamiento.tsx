import * as React from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { resumenDeSesion } from '@/domain/resumen'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import {
  ComoTeSentiste,
  EjerciciosRealizados,
  EncabezadoLogro,
  MetricasSesion,
  TarjetaRecord,
} from '@/features/sesiones/resumen/componentes'
import { useGuardarSensacion, useSesionTerminada } from '@/features/sesiones/usar-sesion-terminada'

/**
 * Resumen de un entrenamiento terminado: lo que se registró, sin agregar
 * nada. Llega al finalizar en Entrenamiento activo y desde «Ver resumen».
 */
export default function ResumenEntrenamiento() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()
  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4">
        {!enLinea && <AvisoSinConexion />}
        <LimiteErrores clave={pathname}>
          <Contenido />
        </LimiteErrores>
      </div>
    </div>
  )
}

function Contenido() {
  const { sesionId = '' } = useParams()
  const { sesion: usuario } = useSesion()
  const cliente = useClienteDelPerfil(usuario?.usuarioId ?? '')
  const { sesion, historial, cargando, error, reintentar } = useSesionTerminada(cliente.data?.id, sesionId)
  const guardarSensacion = useGuardarSensacion()
  const navegar = useNavigate()
  const resumen = React.useMemo(() => (sesion ? resumenDeSesion(sesion, historial) : null), [sesion, historial])

  if (cliente.isError || error) {
    return (
      <div className="pt-6">
        <EstadoError alReintentar={reintentar} />
      </div>
    )
  }
  if (cliente.isPending || cargando) return <EstadoCarga etiqueta="Preparando el resumen" />
  if (!sesion || !resumen || sesion.estado !== 'completada') {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="No encontramos este entrenamiento"
          texto="Puede que se haya descartado o que todavía no esté terminado."
          accion={
            <Link to="/cliente" className="text-[15px] underline underline-offset-4">
              Volver al inicio
            </Link>
          }
        />
      </div>
    )
  }

  const record = resumen.records[0]
  const enlaceRecord = record ? `/cliente/progreso?ver=fuerza&periodo=todo&ej=${encodeURIComponent(record.clave)}` : ''

  return (
    <>
      <div className="space-y-4 pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
        <EncabezadoLogro completa={resumen.completa} rutina={sesion.rutina} series={resumen.series} />
        <MetricasSesion r={resumen} />
        <TarjetaRecord records={resumen.records} enlace={enlaceRecord} />
        <EjerciciosRealizados ejercicios={resumen.ejercicios} />
        <ComoTeSentiste valor={sesion.sensacion ?? null} alElegir={(v) => void guardarSensacion(sesion, v)} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(to_top,var(--fondo)_70%,transparent)] pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="mx-auto max-w-[480px] px-4">
          <button
            type="button"
            onClick={() => navegar('/cliente')}
            className="h-14 w-full rounded-[16px] bg-accion text-[17px] font-semibold text-accion-texto transition-colors hover:bg-accion-hover"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    </>
  )
}
