import * as React from 'react'
import { EsqueletoEntrenar } from '@/core/tacto/esqueletos'
import { CalendarDays, Check, ChevronRight, History, Play, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import type { AsignacionRutina } from '@/domain/modelos'
import { cicloEnOrden, queToca, seguimientoDe } from '@/domain/seguimiento'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { buscarRutinas } from '@/features/biblioteca/buscar'
import { claveFotoDeZona, cortasDelClub } from '@/features/biblioteca/destacadas'
import { rutinasPorZona } from '@/features/biblioteca/filtrar'
import { textoNivel, ZONAS, type Zona } from '@/features/biblioteca/modelos'
import { EncabezadoEntrenar } from '@/features/biblioteca/pestanas-entrenar'
import type { ItemCatalogo } from '@/features/catalogo/convertir'
import { useCatalogo, useEjercicios } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { useFotoDeEjercicio } from '@/features/imagenes/preferencia'
import { TarjetaFoto } from '@/features/imagenes/tarjeta-foto'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO, desdeFechaISO, nombreDia, type FechaISO } from '@/lib/fechas'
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
  const ejercicios = useEjercicios()

  const enCurso = React.useMemo(() => programasEnCurso(asignaciones.data ?? [], hoyISO), [asignaciones.data, hoyISO])
  const delProfe = enCurso.find((a) => a.origen !== 'socio')
  const propia = enCurso.find((a) => a.origen === 'socio')
  const rutina = delProfe ?? propia

  const sueltos = React.useMemo(() => catalogo.data?.sueltos ?? [], [catalogo.data])
  const conteo = React.useMemo(() => rutinasPorZona(sueltos), [sueltos])
  const club = React.useMemo(() => {
    const deZona = zona ? sueltos.filter((s) => s.zonas?.includes(zona)) : sueltos
    return buscarRutinas(deZona, texto)
  }, [sueltos, texto, zona])
  const cortas = React.useMemo(() => cortasDelClub(sueltos), [sueltos])
  const filtrando = texto.trim() !== '' || zona !== null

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
        <EstadoCarga etiqueta="Cargando tus rutinas">
          <EsqueletoEntrenar />
        </EstadoCarga>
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
          {rutina ? (
            <TuRutina
              a={rutina}
              propia={!delProfe}
              sesiones={sesiones.data ?? []}
              hoy={hoy}
              hoyISO={hoyISO}
              alAbrirPrograma={() => navegar(rutaPrograma(rutina.id))}
            />
          ) : (
            <CuantosDias />
          )}

          <section aria-labelledby="titulo-zonas">
            <h2 id="titulo-zonas" className="font-display text-[24px] leading-none font-normal">
              Por zona
            </h2>
            <ul className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {ZONAS.filter((z) => conteo[z.id] > 0).map((z) => (
                <li key={z.id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={zona === z.id}
                    aria-label={`${z.texto}, ${conteo[z.id]} ${conteo[z.id] === 1 ? 'rutina' : 'rutinas'}`}
                    onClick={() => setZona((x) => (x === z.id ? null : z.id))}
                    className="flex w-[76px] flex-col items-center text-center active:opacity-70"
                  >
                    <CirculoZona claveFoto={claveFotoDeZona(ejercicios.data ?? [], z.id)} elegida={zona === z.id} />
                    <span className={cn('mt-1.5 text-[13.5px] font-medium', zona === z.id && 'text-marca-elegido')}>{z.texto}</span>
                    <span className="text-[11.5px] text-tinta-tenue tabular-nums">{conteo[z.id]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {!filtrando && cortas.length > 0 && (
            <section aria-labelledby="titulo-cortas">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="titulo-cortas" className="font-display text-[24px] leading-none font-normal">
                  Cortas, para hoy
                </h2>
                <span className="text-[13.5px] text-tinta-suave">Del club</span>
              </div>
              <ul className="-mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                {cortas.map((s) => (
                  <li key={s.id} className="shrink-0">
                    <Link to={rutaSuelto(s.id, hoyISO)} className="block active:opacity-80">
                      <TarjetaFoto claveFoto={fotoDeSuelto(s)} className="h-[200px] w-[160px]">
                        <span data-varias-lineas className="line-clamp-2 block text-[15.5px] leading-tight font-semibold">
                          {s.nombre}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] text-white/85">
                          {[s.minutos ? `${s.minutos} min` : null, textoNivel(s.nivel)].filter(Boolean).join(' · ')}
                        </span>
                      </TarjetaFoto>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="titulo-club">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-club" className="font-display text-[24px] leading-none font-normal">
                Del club
              </h2>
              <span className="text-[13.5px] text-tinta-suave">
                {club.length} {club.length === 1 ? 'rutina' : 'rutinas'}
              </span>
            </div>
            {club.length === 0 ? (
              <div className="mt-3">
                <EstadoVacio titulo="No encontramos rutinas" texto="Probá con otra palabra o sacá la zona elegida." />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-linea border-y border-linea">
                {club.map((s) => (
                  <li key={s.id}>
                    <Link to={rutaSuelto(s.id, hoyISO)} className="flex min-h-[72px] items-center gap-3 py-2.5 active:opacity-70">
                      <MiniaturaEjercicio
                        claveFoto={fotoDeSuelto(s)}
                        nombre={s.nombre}
                        soloIcono
                        className="size-14 shrink-0 rounded-[12px]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-medium">{s.nombre}</span>
                        <span className="mt-0.5 block truncate text-[13.5px] text-tinta-suave">{datosSuelto(s)}</span>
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
  hoy,
  hoyISO,
  alAbrirPrograma,
}: {
  a: AsignacionRutina
  propia: boolean
  sesiones: Parameters<typeof cicloEnOrden>[1]
  hoy: Date
  hoyISO: FechaISO
  alAbrirPrograma: () => void
}) {
  const fijos = seguimientoDe(a) === 'dias_fijos'
  const ciclo = fijos ? null : cicloEnOrden(a, sesiones)
  const toca = queToca(a, sesiones, hoy)
  const titulo = propia ? 'Tu plan' : 'Tu rutina'
  const hechos = ciclo?.filter((c) => c.estado === 'hecho').length ?? 0
  const dias = a.plantilla.dias.map((d, i) => ({ d, i }))
  const primero = dias.findIndex(({ d }) => d.id === toca.diaId)
  const orden = primero > 0 ? [dias[primero]!, ...dias.filter((_, k) => k !== primero)] : dias
  const textoToca =
    toca.fecha === null ? 'Te sigue' : toca.fecha === hoyISO ? 'Te toca hoy' : `Te toca el ${nombreDia(desdeFechaISO(toca.fecha), 'long')}`

  return (
    <section aria-labelledby="titulo-tu-rutina">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-tu-rutina" className="min-w-0 truncate font-display text-[24px] leading-tight font-normal">
          {titulo} <span className="text-tinta-suave">· {a.plantilla.nombre}</span>
        </h2>
        <Link to={rutaHistorial()} className="inline-flex h-11 shrink-0 items-center gap-1.5 text-[14px] text-tinta-suave">
          <History aria-hidden className="size-4" /> Historial
        </Link>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[13.5px] text-tinta-suave">
          {fijos ? 'Con días fijos' : 'En orden, cuando vengas'}
          {ciclo && hechos > 0 ? ` · ${hechos} de ${ciclo.length} hechos` : ''}
        </p>
        <button
          type="button"
          onClick={alAbrirPrograma}
          className="-my-2 inline-flex h-11 shrink-0 items-center gap-1.5 text-[14px] text-tinta-suave"
        >
          <CalendarDays aria-hidden className="size-4" /> Ver
        </button>
      </div>
      <ul aria-label="Días de la rutina" className="-mx-4 mt-2 flex gap-2.5 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
        {orden.map(({ d, i }) => {
          const esPrimero = d.id === toca.diaId
          const hecho = !esPrimero && ciclo?.[i]?.estado === 'hecho'
          const diaSemana = a.calendario
            .filter((c) => c.diaId === d.id)
            .map((c) => NOMBRE_DIA[c.diaSemana])
            .join(' y ')
          const cuando = fijos ? diaSemana || `Día ${i + 1}` : `Día ${i + 1}`
          const estado = esPrimero ? textoToca : hecho ? 'Hecho' : null
          const foto = d.ejercicios.find((e) => e.ejercicio.claveFoto)?.ejercicio.claveFoto ?? null
          return (
            <li key={d.id} className="shrink-0">
              <Link
                to={rutaDetalleRutina(a.id, d.id, hoyISO)}
                aria-label={[estado, d.nombre, cuando].filter(Boolean).join(', ')}
                className={cn('block rounded-[22px] active:opacity-85', esPrimero && 'outline-2 outline-offset-3 outline-marca-elegido')}
              >
                <TarjetaFoto
                  claveFoto={foto}
                  categoria={d.categoria}
                  atenuada={hecho}
                  className={cn('h-[250px]', esPrimero ? 'w-[236px]' : 'w-[150px]')}
                  arriba={
                    <span className={cn('flex items-center gap-1 text-[12px]', !esPrimero && 'text-white/85')}>
                      {hecho && <Check aria-hidden className="size-3.5" strokeWidth={2.5} />}
                      {[estado, cuando].filter(Boolean).join(' · ')}
                    </span>
                  }
                >
                  <span
                    data-varias-lineas
                    className={cn(
                      'line-clamp-2 block font-display leading-[1.05] font-light break-words',
                      esPrimero ? 'text-[28px]' : 'text-[22px]',
                    )}
                  >
                    {d.nombre}
                  </span>
                  {esPrimero && (
                    <span className="mt-2.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[14.5px] font-medium text-tinta">
                      <Play aria-hidden className="size-3.5 fill-current" /> Empezar
                    </span>
                  )}
                </TarjetaFoto>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Círculo con la foto de la zona; lo elegido, con borde turquesa. */
function CirculoZona({ claveFoto, elegida }: { claveFoto: string | null; elegida: boolean }) {
  const foto = useFotoDeEjercicio(claveFoto)
  return (
    <span
      className={cn(
        'block size-[68px] overflow-hidden rounded-full border-2 bg-fondo',
        elegida ? 'border-marca-elegido' : 'border-superficie shadow-[0_0_0_1px_var(--color-linea)]',
      )}
    >
      {foto && (
        <img
          src={foto.tamanos[0]?.src ?? foto.src}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ objectPosition: foto.encuadre }}
          className="size-full object-cover"
        />
      )}
    </span>
  )
}

/** La foto de una rutina del club: la de su primer ejercicio que tenga. */
function fotoDeSuelto(s: ItemCatalogo): string | null {
  return s.dias.flatMap((d) => d.items).find((i) => i.media)?.media ?? null
}

function datosSuelto(s: ItemCatalogo): string {
  return [s.minutos ? `${s.minutos} min` : null, textoNivel(s.nivel), `${s.dias[0]?.items.length ?? 0} ejercicios`]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Sin rutina del profe (lienzo PL2 compacta, 23/12/2026): «¿Cuántos días podés venir?» en el azul
 * de la marca, con 2 a 5 días en pastillas que llevan directo a los planes de esos días.
 */
function CuantosDias() {
  return (
    <section
      aria-labelledby="titulo-cuantos-dias"
      className="relative overflow-hidden rounded-[20px] bg-[linear-gradient(150deg,#0B6A85,var(--marca)_50%,#053A49)] py-3.5 pr-3.5 pl-4 text-white"
    >
      <span aria-hidden className="absolute -top-10 -right-6 size-[130px] rounded-full border-[20px] border-[rgb(63_198_214/0.16)]" />
      <div className="relative flex items-baseline justify-between gap-2">
        <h2 id="titulo-cuantos-dias" className="font-display text-[19px] leading-tight font-light">
          ¿Cuántos días podés venir?
        </h2>
        <span className="shrink-0 text-[12px] text-white/75">por semana</span>
      </div>
      <ul className="relative mt-2.5 grid grid-cols-4 gap-1.5">
        {[2, 3, 4, 5].map((d) => (
          <li key={d}>
            <Link
              to={rutaElegirPlan(d)}
              aria-label={`${d} días`}
              data-tacto="seleccion"
              className="flex h-11 items-baseline justify-center gap-1 rounded-full border border-white/45 bg-white/15 pt-[11px] backdrop-blur-md transition-colors active:bg-white active:text-marca"
            >
              <span className="font-display text-[19px] leading-none font-light tabular-nums">{d}</span>
              <span className="text-[11.5px] opacity-85">días</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
