import * as React from 'react'
import { CalendarDays, ChartNoAxesColumnIncreasing, ChevronRight, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import type { AsignacionRutina } from '@/domain/modelos'
import { cicloEnOrden, seguimientoDe } from '@/domain/seguimiento'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { normalizar } from '@/features/biblioteca/buscar'
import { rutinasPorZona } from '@/features/biblioteca/filtrar'
import { textoNivel, textoZona, ZONAS, type Zona } from '@/features/biblioteca/modelos'
import { EncabezadoEntrenar } from '@/features/biblioteca/pestanas-entrenar'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { Acceso } from '@/features/entrenamientos/componentes'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO, type FechaISO } from '@/lib/fechas'
import { cn } from '@/lib/cn'
import { rutaDetalleRutina, rutaEjercicios, rutaElegirPlan, rutaEntrenamientos, rutaHistorial, rutaPrograma, rutaSuelto } from '../rutas'

const NOMBRE_DIA = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

/**
 * Entrenar › Rutinas: la rutina del profe (o el plan propio) con sus días en
 * orden y cuál sigue, y la biblioteca de rutinas del club con buscador y zonas.
 * Tocar un día de la rutina lo abre para hacerlo hoy; una del club, como
 * entrenamiento suelto (no mueve la rutina).
 */
export default function Entrenamientos() {
  const { sesion } = useSesion()
  const navegar = useNavigate()
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)
  const [texto, setTexto] = React.useState('')
  const [zona, setZona] = React.useState<Zona | null>(null)

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const sesiones = useSesionesDelAlumno(cliente.data?.id)
  const catalogo = useCatalogo()

  const enCurso = React.useMemo(() => programasEnCurso(asignaciones.data ?? [], hoyISO), [asignaciones.data, hoyISO])
  const delProfe = enCurso.find((a) => a.origen !== 'socio')
  const propia = enCurso.find((a) => a.origen === 'socio')
  const rutina = delProfe ?? propia

  const sueltos = React.useMemo(() => catalogo.data?.sueltos ?? [], [catalogo.data])
  const conteo = React.useMemo(() => rutinasPorZona(sueltos), [sueltos])
  const club = React.useMemo(() => {
    const q = normalizar(texto)
    return sueltos.filter((s) => {
      if (zona && !s.zonas?.includes(zona)) return false
      if (!q) return true
      const donde = normalizar(`${s.nombre} ${s.objetivo ?? ''} ${(s.zonas ?? []).map(textoZona).join(' ')}`)
      return q.split(' ').every((p) => donde.includes(p))
    })
  }, [sueltos, texto, zona])

  const error = cliente.isError || asignaciones.isError || catalogo.isError
  const cargando = cliente.isPending || (cliente.data && asignaciones.isPending) || catalogo.isPending

  return (
    <div className="space-y-5">
      <EncabezadoEntrenar rutinas={rutaEntrenamientos()} ejercicios={rutaEjercicios()} />
      {error ? (
        <EstadoError
          alReintentar={() => {
            void cliente.refetch()
            void asignaciones.refetch()
            void catalogo.refetch()
          }}
        />
      ) : cargando ? (
        <EstadoCarga etiqueta="Cargando tus rutinas" />
      ) : (
        <div className="animate-aparecer space-y-6">
          <label className="relative block">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-tinta-tenue" />
            <input
              type="search"
              aria-label="Buscar rutina o músculo"
              placeholder="Buscar rutina o músculo"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className="h-11 w-full rounded-full border border-linea-fuerte bg-superficie pr-4 pl-10 text-[15px] outline-none focus:border-marca-elegido"
            />
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {ZONAS.filter((z) => conteo[z.id] > 0).map((z) => (
              <button
                key={z.id}
                type="button"
                aria-pressed={zona === z.id}
                onClick={() => setZona((x) => (x === z.id ? null : z.id))}
                className={cn(
                  'h-10 shrink-0 rounded-full border px-4 text-[14px] whitespace-nowrap transition-colors',
                  zona === z.id ? 'border-[1.5px] border-marca-elegido font-semibold text-marca-elegido' : 'border-linea-fuerte bg-superficie text-tinta',
                )}
              >
                {z.texto} <span className="text-tinta-tenue">{conteo[z.id]}</span>
              </button>
            ))}
          </div>

          {rutina ? (
            <TuRutina
              a={rutina}
              propia={!delProfe}
              sesiones={sesiones.data ?? []}
              hoyISO={hoyISO}
              alAbrirPrograma={() => navegar(rutaPrograma(rutina.id))}
            />
          ) : (
            <Link to={rutaElegirPlan()} className="flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-linea bg-superficie px-4 active:opacity-70">
              <span>
                <span className="block text-[16px] font-semibold">Elegí tu plan</span>
                <span className="block text-[13.5px] text-tinta-suave">Todavía no tenés una rutina de tu profe.</span>
              </span>
              <ChevronRight aria-hidden className="size-5 text-tinta-suave" />
            </Link>
          )}

          <nav aria-label="Accesos" className="divide-y divide-linea border-y border-linea">
            <Acceso icono={ChartNoAxesColumnIncreasing} titulo="Historial" texto="Mis entrenamientos" alTocar={() => navegar(rutaHistorial())} />
          </nav>

          <section aria-labelledby="titulo-club">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-club" className="text-[20px] font-semibold tracking-[-0.02em]">Del club</h2>
              <span className="text-[13.5px] text-tinta-suave">{club.length} {club.length === 1 ? 'rutina' : 'rutinas'}</span>
            </div>
            {club.length === 0 ? (
              <div className="mt-3">
                <EstadoVacio titulo="No encontramos rutinas" texto="Probá con otra palabra o sacá la zona elegida." />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-linea overflow-hidden rounded-[16px] border border-linea bg-superficie">
                {club.map((s) => (
                  <li key={s.id}>
                    <Link to={rutaSuelto(s.id, hoyISO)} className="flex min-h-[64px] items-center gap-3 px-4 py-3 active:opacity-70">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-medium">{s.nombre}</span>
                        <span className="mt-0.5 block truncate text-[13.5px] text-tinta-suave">
                          {[s.minutos ? `${s.minutos} min` : null, textoNivel(s.nivel), `${s.dias[0]?.items.length ?? 0} ejercicios`].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function TuRutina({
  a,
  propia,
  sesiones,
  hoyISO,
  alAbrirPrograma,
}: {
  a: AsignacionRutina
  propia: boolean
  sesiones: Parameters<typeof cicloEnOrden>[1]
  hoyISO: FechaISO
  alAbrirPrograma: () => void
}) {
  const fijos = seguimientoDe(a) === 'dias_fijos'
  const ciclo = fijos ? null : cicloEnOrden(a, sesiones)
  const titulo = propia ? 'Tu plan' : 'Tu rutina'
  return (
    <section aria-labelledby="titulo-tu-rutina">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-tu-rutina" className="text-[20px] font-semibold tracking-[-0.02em]">
          {titulo} <span className="font-normal text-tinta-suave">· {a.plantilla.nombre}</span>
        </h2>
        <button type="button" onClick={alAbrirPrograma} className="inline-flex h-11 shrink-0 items-center gap-1 text-[14px] text-tinta-suave">
          <CalendarDays aria-hidden className="size-4" /> Ver
        </button>
      </div>
      <p className="text-[13.5px] text-tinta-suave">{fijos ? 'Con días fijos' : 'En orden, cuando vengas'}</p>
      <ul className="mt-2 divide-y divide-linea overflow-hidden rounded-[16px] border border-linea bg-superficie">
        {a.plantilla.dias.map((d, i) => {
          const estado = ciclo?.[i]?.estado
          const dias = a.calendario.filter((c) => c.diaId === d.id).map((c) => NOMBRE_DIA[c.diaSemana]).join(' y ')
          return (
            <li key={d.id}>
              <Link to={rutaDetalleRutina(a.id, d.id, hoyISO)} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5 active:opacity-70">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium">{d.nombre}</span>
                  <span className="block text-[13px] text-tinta-suave">{fijos ? dias || `Día ${i + 1}` : `Día ${i + 1}`}</span>
                </span>
                {estado === 'sigue' && <span className="text-[13.5px] font-semibold text-marca-elegido">Sigue</span>}
                {estado === 'hecho' && <span className="text-[13.5px] text-tinta-suave">Hecho</span>}
                <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
