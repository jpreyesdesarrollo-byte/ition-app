import * as React from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { contraLaVezPasada, resumenDeSesion } from '@/domain/resumen'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { BloqueResumen, ComoTeSentiste, EjerciciosRealizados } from '@/features/sesiones/resumen/componentes'
import { useGuardarSensacion, useSesionTerminada } from '@/features/sesiones/usar-sesion-terminada'
import { compartir, esApp } from '@/lib/nativo'
import { useBarraDeEstado } from '@/lib/use-nativo'
import { textoParaCompartir } from '@/features/sesiones/resumen/compartir'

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
  useBarraDeEstado('clara')
  const puedeCompartir = esApp() || typeof navigator.share === 'function'
  const resumen = React.useMemo(() => (sesion ? resumenDeSesion(sesion, historial) : null), [sesion, historial])
  const comparaciones = React.useMemo(() => (sesion ? contraLaVezPasada(sesion, historial) : new Map()), [sesion, historial])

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

  const enlaceRecord = (clave: string) => `/cliente/progreso?ver=fuerza&periodo=todo&ej=${encodeURIComponent(clave)}`
  const mejoras = sesion.ejercicios.flatMap((e) => {
    const c = comparaciones.get(e.ejercicioId)
    if (!c || c.diferencia <= 0) return []
    const record = resumen.records.find((r) => r.clave.startsWith(`${e.ejercicioId}|`)) ?? null
    return [{ nombre: e.nombre, clave: e.ejercicioAsignadoId, comparacion: c, record }]
  })

  return (
    <>
      <div className="space-y-7 pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
        <BloqueResumen r={resumen} rutina={sesion.rutina} mejoras={mejoras} enlaceRecord={enlaceRecord} />
        <ComoTeSentiste valor={sesion.sensacion ?? null} alElegir={(v) => void guardarSensacion(sesion, v)} />
        <EjerciciosRealizados ejercicios={resumen.ejercicios} comparaciones={comparaciones} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(to_top,var(--fondo)_70%,transparent)] pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="mx-auto flex max-w-[480px] gap-2 px-4">
          {puedeCompartir && (
            <button
              type="button"
              onClick={() => void compartir({ titulo: sesion.rutina, texto: textoParaCompartir(sesion.rutina, resumen) })}
              className="h-12 flex-1 rounded-full border border-linea-fuerte bg-tarjeta text-[16px] font-medium"
            >
              Compartir
            </button>
          )}
          <button
            type="button"
            onClick={() => navegar('/cliente')}
            className="h-12 flex-1 rounded-full bg-accion text-[16px] font-medium text-accion-texto transition-colors hover:bg-accion-hover"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    </>
  )
}
