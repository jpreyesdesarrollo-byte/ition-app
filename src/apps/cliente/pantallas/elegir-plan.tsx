import * as React from 'react'
import { tocar } from '@/core/tacto/vibrar'
import { ChevronRight } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { plantillaDeCatalogo, type ItemCatalogo } from '@/features/catalogo/convertir'
import { claseOpcionPaso, PantallaPaso } from '@/features/biblioteca/pantalla-paso'
import { PantallaSimple } from '@/features/catalogo/pantalla-simple'
import { cn } from '@/lib/cn'
import { useCatalogo, useElegirPlan } from '@/features/catalogo/usar-catalogo'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { formatoSerie } from '@/features/catalogo/formato'
import { rutaElegirPlan } from '../rutas'

const NIVEL: Record<string, string> = { inicial: 'Inicial', intermedio: 'Intermedio', avanzado: 'Avanzado' }
const CANTIDADES = [2, 3, 4, 5]
const dias = (n: number) => (n === 1 ? '1 día' : `${n} días`)

/** Elegir un plan precargado: días por semana → planes de esa cantidad → detalle. */
export default function ElegirPlan() {
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const catalogo = useCatalogo()
  const [params] = useSearchParams()
  const cantidad = Number(params.get('dias')) || null
  const planId = params.get('plan')

  const simple = (n: React.ReactNode) => <PantallaSimple volverA="/cliente">{n}</PantallaSimple>
  if (cliente.isError || asignaciones.isError || catalogo.isError) {
    return simple(<EstadoError alReintentar={() => void Promise.all([cliente.refetch(), asignaciones.refetch(), catalogo.refetch()])} />)
  }
  if (cliente.isPending || asignaciones.isPending || catalogo.isPending) return simple(<EstadoCarga etiqueta="Cargando los planes" />)
  if (asignaciones.data?.some((a) => a.origen !== 'socio')) {
    return simple(
      <EstadoVacio
        titulo="Tu profe ya te armó una rutina"
        texto="Seguí la que tenés en Inicio. Si un día querés hacer otra cosa, elegí un entrenamiento suelto."
        accion={<Link to="/cliente" className="text-[15px] underline underline-offset-4">Volver al inicio</Link>}
      />,
    )
  }
  const planes = catalogo.data.planes
  const actual = asignaciones.data?.find((a) => a.origen === 'socio')?.plantilla.id ?? null
  const plan = planId ? planes.find((p) => p.id === planId) : undefined
  if (plan) return simple(<DetallePlan plan={plan} actual={actual === plan.id} clienteId={cliente.data?.id} />)
  if (cantidad) return <PlanesDe cantidad={cantidad} planes={planes} actual={actual} />
  return <Cantidades planes={planes} />
}

/** Fila de un paso con foto: vidrio claro, título, bajada y chevron. */
function FilaPaso({ titulo, bajada, detalle, dato }: { titulo: React.ReactNode; bajada?: React.ReactNode; detalle?: React.ReactNode; dato?: React.ReactNode }) {
  return (
    <span className={cn('flex min-h-[64px] items-center gap-3 px-4 py-3', claseOpcionPaso(false))}>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16.5px] font-medium">{titulo}</span>
        {bajada && <span className="mt-0.5 block truncate text-[13.5px] text-white/72">{bajada}</span>}
        {detalle && <span className="mt-0.5 block truncate text-[13.5px] text-white/90">{detalle}</span>}
      </span>
      {dato && <span className="inline-flex shrink-0 items-center gap-1 text-[13.5px] whitespace-nowrap text-white/75">{dato}</span>}
    </span>
  )
}

function Cantidades({ planes }: { planes: ItemCatalogo[] }) {
  return (
    <PantallaPaso volverA="/cliente" categoria="fuerza-cuerpo-completo" paso={1} total={3}>
      <section aria-labelledby="titulo-cantidad" className="animate-aparecer">
        <p className="mt-7 text-[13px] text-white/75">Paso 1 de 3</p>
        <h1 id="titulo-cantidad" className="mt-1.5 text-[32px] leading-[1.1] font-light text-white">¿Cuántos días podés entrenar por semana?</h1>
        <p className="mt-2 text-[15px] text-white/75">Elegí lo que podés sostener. Lo cambiás cuando quieras.</p>
        <ul className="mt-6 space-y-2.5">
          {CANTIDADES.map((n) => {
            const hay = planes.filter((p) => p.dias_semana === n).length
            return (
              <li key={n}>
                <Link to={rutaElegirPlan(n)} data-tacto="seleccion" className="block active:opacity-80">
                  <FilaPaso titulo={dias(n)} dato={<>{hay === 1 ? '1 plan' : `${hay} planes`}<ChevronRight className="size-4" aria-hidden /></>} />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </PantallaPaso>
  )
}

function PlanesDe({ cantidad, planes, actual }: { cantidad: number; planes: ItemCatalogo[]; actual: string | null }) {
  const deEsos = planes.filter((p) => p.dias_semana === cantidad)
  return (
    <PantallaPaso volverA="/cliente" categoria="fuerza-tren-superior" paso={2} total={3}>
      <section aria-labelledby="titulo-planes" className="animate-aparecer">
        <p className="mt-7 text-[13px] text-white/75">Paso 2 de 3 · {dias(cantidad)} por semana</p>
        <h1 id="titulo-planes" className="mt-1.5 text-[32px] leading-[1.1] font-light text-white">Elegí un plan</h1>
        {deEsos.length === 0 ? (
          <>
            <p className="mt-4 text-[15px] text-white/85">No hay planes de {dias(cantidad)} por ahora. Probá con otra cantidad:</p>
            <ul className="mt-4 space-y-2.5">
              {CANTIDADES.filter((n) => n !== cantidad && planes.some((p) => p.dias_semana === n)).map((n) => (
                <li key={n}>
                  <Link to={rutaElegirPlan(n)} replace data-tacto="seleccion" className="block active:opacity-80">
                    <FilaPaso titulo={dias(n)} dato={<ChevronRight className="size-4" aria-hidden />} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <ul aria-label="Planes" className="mt-6 space-y-2.5">
            {deEsos.map((p) => (
              <li key={p.id}>
                <Link to={rutaElegirPlan(cantidad, p.id)} data-tacto="seleccion" className="block active:opacity-80">
                  <FilaPaso
                    titulo={p.nombre}
                    bajada={[NIVEL[p.nivel] ?? p.nivel, p.minutos ? `${p.minutos} min` : null, p.id === actual ? 'Tu plan actual' : null].filter(Boolean).join(' · ')}
                    detalle={p.objetivo}
                    dato={<ChevronRight className="size-4" aria-hidden />}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PantallaPaso>
  )
}

function DetallePlan({ plan, actual, clienteId }: { plan: ItemCatalogo; actual: boolean; clienteId: string | undefined }) {
  const navegar = useNavigate()
  const { avisar } = useAvisos()
  const elegir = useElegirPlan(clienteId)
  const [error, setError] = React.useState<string | null>(null)
  const rutina = React.useMemo(() => plantillaDeCatalogo(plan), [plan])

  const confirmar = () => {
    setError(null)
    elegir.mutate(plan.id, {
      onSuccess: () => {
        void tocar('confirmacion')
        avisar(`Listo: tu plan es ${plan.nombre}.`)
        navegar('/cliente', { replace: true })
      },
      onError: (e) => {
        void tocar('error')
        setError(e instanceof Error ? e.message : 'No pudimos guardar tu plan. Probá de nuevo.')
      },
    })
  }

  return (
    <article aria-labelledby="titulo-plan" className="animate-aparecer pb-24">
      <p className="mt-2 text-[14px] text-tinta-suave">
        {[`${dias(rutina.dias.length)} por semana`, NIVEL[plan.nivel] ?? plan.nivel, plan.minutos ? `${plan.minutos} min` : null].filter(Boolean).join(' · ')}
      </p>
      <h1 id="titulo-plan" className="text-[26px] leading-tight font-semibold tracking-[-0.02em]">{plan.nombre}</h1>
      {plan.objetivo && <p className="mt-2 text-[16px]">{plan.objetivo}</p>}
      {plan.notas && <p className="mt-2 text-[15px] text-tinta-suave">{plan.notas}</p>}

      {rutina.dias.map((d, i) => (
        <section key={d.id} aria-labelledby={`dia-${d.id}`} className="mt-7">
          <h2 id={`dia-${d.id}`} className="text-[18px] font-semibold tracking-[-0.01em]">
            Día {i + 1} · {d.nombre}
          </h2>
          <ul className="mt-2 border-t border-linea">
            {d.ejercicios.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-4 border-b border-linea py-2.5 text-[15px]">
                <span className="min-w-0 truncate">{e.ejercicio.nombre}</span>
                <span className="shrink-0 whitespace-nowrap text-tinta-suave">{formatoSerie(e)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-fondo pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="mx-auto max-w-[480px] px-4">
          {error && <p role="alert" className="mb-2 text-[14px] text-peligro">{error}</p>}
          {actual ? (
            <p className="flex h-[var(--alto-boton)] items-center justify-center text-[15px] text-tinta-suave">Es tu plan actual</p>
          ) : (
            <Boton ancho onClick={confirmar} disabled={elegir.isPending}>
              {elegir.isPending ? 'Guardando…' : 'Elegir este plan'}
            </Boton>
          )}
        </div>
      </div>
    </article>
  )
}
