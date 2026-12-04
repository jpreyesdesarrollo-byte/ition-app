import * as React from 'react'
import { ArrowLeft, Check, ChevronRight } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { cantidadEjercicios } from '@/domain/entrenamiento'
import type { AsignacionRutina, Cliente } from '@/domain/modelos'
import { avanceDelPrograma, limitesDelPrograma, numeroDeSemana, semanaDelPrograma, type DiaDelPrograma } from '@/domain/programa'
import { cicloEnOrden, seguimientoDe } from '@/domain/seguimiento'
import { lunesDe } from '@/domain/semana'
import type { SesionActiva } from '@/domain/sesion-activa'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import {
  ETIQUETA_ESTADO_PROGRAMA,
  FilaDia,
  NavegacionSemanas,
  PortadaPrograma,
  SelectorVista,
  type VistaPrograma,
} from '@/features/programa/componentes'
import { VistaDetalle } from '@/features/programa/vista-detalle'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO, desdeFechaISO, sumarDias, type FechaISO } from '@/lib/fechas'
import { rutaDetalleRutina, rutaResumen } from '../rutas'

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/

/**
 * Mi programa: la planificación de una asignación, semana a semana, y su
 * información general. Se llega desde Mi programa (Inicio) o Entrenamientos.
 */
export default function Programa() {
  const enLinea = useEnLinea()
  const { pathname } = useLocation()
  return (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        {!enLinea && <AvisoSinConexion />}
        <LimiteErrores clave={pathname}>
          <Datos />
        </LimiteErrores>
      </div>
    </div>
  )
}

function Datos() {
  const { asignacionId = '' } = useParams()
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const sesiones = useSesionesDelAlumno(cliente.data?.id)

  if (cliente.isError || asignaciones.isError || sesiones.isError) {
    return (
      <div className="pt-6">
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void asignaciones.refetch()
            sesiones.refetch()
          }}
        />
      </div>
    )
  }
  if (cliente.isPending || (cliente.data && (asignaciones.isPending || sesiones.isPending))) {
    return (
      <div className="pt-4">
        <EstadoCarga etiqueta="Abriendo tu programa" />
      </div>
    )
  }
  const asignacion = asignaciones.data?.find((a) => a.id === asignacionId)
  if (!cliente.data || !asignacion) {
    return (
      <div className="pt-6">
        <EstadoVacio
          titulo="No encontramos este programa"
          texto="Puede que tu entrenador todavía no te haya asignado uno o que ya no esté vigente."
          accion={
            <Link to="/cliente" className="text-[15px] underline underline-offset-4">
              Volver al inicio
            </Link>
          }
        />
      </div>
    )
  }
  return <Contenido cliente={cliente.data} asignacion={asignacion} todas={asignaciones.data ?? []} sesiones={sesiones.data ?? []} />
}

function descripcionDe(d: DiaDelPrograma): string {
  switch (d.estado) {
    case 'descanso':
      return 'Recuperación'
    case 'fuera':
      return 'Sin entrenamientos asignados'
    case 'otro_programa':
      return `Programa ${d.otraAsignacion!.plantilla.nombre}`
    default:
      if (!d.dia) return ''
      return [d.dia.enfoque, `${cantidadEjercicios(d.dia)} ejercicios`].filter(Boolean).join(' · ')
  }
}

function Contenido({
  cliente,
  asignacion: a,
  todas,
  sesiones,
}: {
  cliente: Cliente
  asignacion: AsignacionRutina
  todas: AsignacionRutina[]
  sesiones: SesionActiva[]
}) {
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [params, setParams] = useSearchParams()

  const limites = React.useMemo(() => limitesDelPrograma(a, hoy), [a, hoy])
  const avance = React.useMemo(() => avanceDelPrograma(a, sesiones, hoy), [a, sesiones, hoy])
  const vista: VistaPrograma = params.get('ver') === 'detalle' ? 'detalle' : 'semana'

  // Semana elegida (en la dirección, así «atrás» desde una rutina vuelve a la misma semana).
  const pedida = params.get('semana')
  const lunes = pedida && FECHA_VALIDA.test(pedida) ? aFechaISO(lunesDe(desdeFechaISO(pedida))) : limites.inicial
  const semana: FechaISO = lunes < limites.primera ? limites.primera : lunes > limites.ultima ? limites.ultima : lunes
  const dias = React.useMemo(() => semanaDelPrograma(a, todas, sesiones, semana, hoy), [a, todas, sesiones, semana, hoy])

  const cambiar = (cambios: Record<string, string | null>) =>
    setParams(
      (actual) => {
        const p = new URLSearchParams(actual)
        for (const [k, v] of Object.entries(cambios)) {
          if (v === null) p.delete(k)
          else p.set(k, v)
        }
        return p
      },
      { replace: true },
    )

  const mover = (semanas: number) => aFechaISO(sumarDias(desdeFechaISO(semana), 7 * semanas))
  const anterior = semana > limites.primera ? mover(-1) : null
  const siguiente = semana < limites.ultima ? mover(1) : null
  const semanaHoy = aFechaISO(lunesDe(hoy))
  const actual = Math.max(1, numeroDeSemana(a, limites.etapa === 'activo' || limites.etapa === 'pausado' ? semanaHoy : limites.inicial))

  const abrir = (d: DiaDelPrograma): (() => void) | null => {
    switch (d.estado) {
      case 'completado':
      case 'reprogramado':
        return () => navegar(rutaResumen(d.sesion!.id))
      case 'pendiente':
      case 'en_curso':
      case 'omitido':
        return () => navegar(rutaDetalleRutina(a.id, d.dia!.id, d.fecha))
      case 'otro_programa':
        return () => navegar(rutaDetalleRutina(d.otraAsignacion!.id, d.dia!.id, d.fecha))
      default:
        return null
    }
  }

  const sinEntrenamientos = dias.every((d) => d.estado === 'descanso' || d.estado === 'fuera' || d.estado === 'otro_programa')
  const subtitulo = [ETIQUETA_ESTADO_PROGRAMA[limites.etapa], limites.total ? `${limites.total} semanas` : 'Sin fecha de fin'].join(' · ')

  return (
    <div className="space-y-4">
      <header className="pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (ubicacion.key !== 'default' ? navegar(-1) : navegar('/cliente/entrenamientos'))}
            aria-label="Volver"
            className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-full text-tinta"
          >
            <ArrowLeft aria-hidden className="size-6" strokeWidth={2} />
          </button>
          <h1 className="text-[28px] leading-none font-bold tracking-[-0.025em]">Mi programa</h1>
        </div>
        <p className="mt-1 text-[15px] text-tinta-suave">{subtitulo}</p>
      </header>

      <PortadaPrograma asignacion={a} limites={limites} semanaActual={actual} avance={avance} />

      <SelectorVista vista={vista} alCambiar={(v) => cambiar({ ver: v === 'detalle' ? 'detalle' : null })} />

      {vista === 'semana' && seguimientoDe(a) === 'orden' ? (
        <div role="tabpanel" id="panel-semana" aria-labelledby="pestana-semana" className="animate-aparecer space-y-2.5">
          <DiasEnOrden asignacion={a} sesiones={sesiones} alAbrir={(diaId) => navegar(rutaDetalleRutina(a.id, diaId, hoyISO))} />
        </div>
      ) : vista === 'semana' ? (
        <div role="tabpanel" id="panel-semana" aria-labelledby="pestana-semana" className="animate-aparecer space-y-2.5">
          <NavegacionSemanas
            lunes={semana}
            numero={numeroDeSemana(a, semana)}
            total={limites.total}
            esActual={semana === semanaHoy}
            anterior={anterior}
            siguiente={siguiente}
            alIr={(l) => cambiar({ semana: l === limites.inicial ? null : l })}
          />
          <ol aria-label="Días de la semana" className="space-y-2">
            {dias.map((d) => (
              <FilaDia key={d.fecha} d={d} asignacion={a} esHoy={d.fecha === hoyISO} alAbrir={abrir(d)} descripcion={descripcionDe(d)} />
            ))}
          </ol>
          {sinEntrenamientos && (
            <p className="px-1 text-center text-[13.5px] text-tinta-suave">Esta semana no tiene entrenamientos de este programa.</p>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panel-detalle" aria-labelledby="pestana-detalle" className="animate-aparecer">
          <VistaDetalle
            asignacion={a}
            objetivo={cliente.objetivo ?? null}
            limites={limites}
            avance={avance}
            alAbrirRutina={(d) => navegar(rutaDetalleRutina(a.id, d.id))}
          />
        </div>
      )}
    </div>
  )
}

/** Rutina en orden: los días en secuencia, sin fechas. Lo hecho en esta vuelta, el que sigue y lo que falta. */
function DiasEnOrden({ asignacion, sesiones, alAbrir }: { asignacion: AsignacionRutina; sesiones: SesionActiva[]; alAbrir: (diaId: string) => void }) {
  const ciclo = cicloEnOrden(asignacion, sesiones)
  return (
    <>
      <p className="px-1 text-[14px] text-tinta-suave">En orden, cuando vengas</p>
      <ol aria-label="Días en orden" className="divide-y divide-linea overflow-hidden rounded-[16px] border border-linea bg-superficie">
        {ciclo.map((c, i) => {
          const d = asignacion.plantilla.dias.find((x) => x.id === c.diaId)!
          const n = cantidadEjercicios(d)
          return (
            <li key={c.diaId} aria-label={`Día ${i + 1}: ${d.nombre}`}>
              <button type="button" onClick={() => alAbrir(c.diaId)} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left active:opacity-70">
                <span className="w-6 shrink-0 text-[15px] text-tinta-suave tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium">{d.nombre}</span>
                  <span className="block text-[13.5px] text-tinta-suave">{n} {n === 1 ? 'ejercicio' : 'ejercicios'}</span>
                </span>
                {c.estado === 'hecho' && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[13px] text-hecho">
                    <Check aria-hidden className="size-3.5" strokeWidth={2.5} /> Hecho
                  </span>
                )}
                {c.estado === 'sigue' && <span className="shrink-0 border-b-[1.5px] border-marca-elegido text-[13px] font-medium text-marca-elegido">Sigue</span>}
                <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}
