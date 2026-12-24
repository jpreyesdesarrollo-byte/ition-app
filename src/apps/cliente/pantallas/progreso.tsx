import * as React from 'react'
import { EsqueletoProgreso } from '@/core/tacto/esqueletos'
import { useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError } from '@/core/ui/estados'
import { inicioDelHistorial, rangoDePeriodo, type MetricaRendimiento, type Periodo } from '@/domain/progreso'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { EstadoInicialProgreso, PERIODOS, PestanasProgreso, SelectorPastilla, type Vista } from '@/features/progreso/componentes'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { VistaConstancia } from '@/features/progreso/vista-constancia'
import { VistaFuerza } from '@/features/progreso/vista-fuerza'
import { VistaRendimiento } from '@/features/progreso/vista-rendimiento'
import { PortadaProgreso } from '@/features/progreso/portada-progreso'
import { rutaResumen } from '../rutas'

const VISTAS: Vista[] = ['fuerza', 'constancia', 'rendimiento']
const METRICAS: MetricaRendimiento[] = ['volumen', 'repeticiones', 'series']
const PERIODO_INICIAL: Periodo = '3m'

/**
 * Progreso del alumno: fuerza, constancia y rendimiento, calculados con lo
 * que registró. La vista, el período y lo elegido quedan en la dirección,
 * así «atrás» y recargar la dejan igual.
 */
export default function Progreso() {
  const { sesion } = useSesion()
  const [hoy] = React.useState(() => new Date())
  const [params, setParams] = useSearchParams()

  const vista: Vista = VISTAS.find((v) => v === params.get('ver')) ?? 'fuerza'
  const periodo: Periodo = PERIODOS.find((p) => p.valor === params.get('periodo'))?.valor ?? PERIODO_INICIAL
  const metrica: MetricaRendimiento = METRICAS.find((m) => m === params.get('metrica')) ?? 'volumen'
  const ejercicio = params.get('ej')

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

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const historial = useHistorial(cliente.data?.id)

  const rango = React.useMemo(
    () => rangoDePeriodo(periodo, hoy, inicioDelHistorial(asignaciones.data ?? [], historial.data ?? [])),
    [periodo, hoy, asignaciones.data, historial.data],
  )

  const verTodo = periodo === 'todo' ? null : () => cambiar({ periodo: 'todo' })

  let contenido: React.ReactNode
  if (cliente.isError || asignaciones.isError || historial.isError) {
    contenido = (
      <EstadoError
        alReintentar={() => {
          void cliente.refetch()
          void asignaciones.refetch()
          void historial.refetch()
        }}
      />
    )
  } else if (cliente.isPending || (cliente.data && (asignaciones.isPending || historial.isPending))) {
    contenido = (
      <EstadoCarga etiqueta="Calculando tu progreso">
        <EsqueletoProgreso />
      </EstadoCarga>
    )
  } else {
    const sesiones = historial.data ?? []
    const plan = asignaciones.data ?? []
    if (sesiones.length === 0 && vista !== 'constancia') {
      contenido = <EstadoInicialProgreso />
    } else if (vista === 'fuerza') {
      contenido = (
        <VistaFuerza
          sesiones={sesiones}
          asignaciones={plan}
          rango={rango}
          hoy={hoy}
          ejercicio={ejercicio}
          alElegirEjercicio={(clave) => cambiar({ ej: clave })}
          alVerTodo={verTodo}
        />
      )
    } else if (vista === 'constancia') {
      contenido = <VistaConstancia sesiones={sesiones} asignaciones={plan} rango={rango} hoy={hoy} alVerTodo={verTodo} />
    } else {
      contenido = (
        <VistaRendimiento
          sesiones={sesiones}
          asignaciones={plan}
          rango={rango}
          metrica={metrica}
          alCambiarMetrica={(m) => cambiar({ metrica: m })}
          ejercicio={params.get('ejr')}
          alCambiarEjercicio={(id) => cambiar({ ejr: id })}
          alVerTodo={verTodo}
        />
      )
    }
  }

  const sesionesListas = historial.data ?? []
  const conPortada =
    !!cliente.data && !asignaciones.isPending && historial.isSuccess && sesionesListas.some((x) => x.estado === 'completada')

  const selector = (
    <SelectorPastilla
      etiqueta="Período"
      valor={periodo}
      opciones={PERIODOS}
      alCambiar={(p) => cambiar({ periodo: p })}
      className="shrink-0"
    />
  )
  const panel = (
    <>
      <PestanasProgreso vista={vista} alCambiar={(v) => cambiar({ ver: v })} />
      <div role="tabpanel" id={`panel-${vista}`} aria-labelledby={`pestana-${vista}`} className="animate-aparecer">
        {contenido}
      </div>
    </>
  )

  if (conPortada) {
    return (
      <div className="pb-2">
        <PortadaProgreso historial={sesionesListas} asignaciones={asignaciones.data ?? []} hoy={hoy} rutaResumen={rutaResumen} />
        <section aria-labelledby="titulo-mas-detalle" className="space-y-4 pt-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="titulo-mas-detalle" className="font-display text-[24px] leading-none font-normal">
              Más detalle
            </h2>
            {selector}
          </div>
          {panel}
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-2">
      <header className="pt-[calc(env(safe-area-inset-top)+8px)]">
        <div className="flex items-center justify-between gap-3">
          <h1 className="animate-aparecer font-display text-[30px] leading-none font-normal">Progreso</h1>
          {selector}
        </div>
        <p className="mt-1 text-[15px] text-tinta-suave">Tu evolución en el tiempo</p>
      </header>
      {panel}
    </div>
  )
}
