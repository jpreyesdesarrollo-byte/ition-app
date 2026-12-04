import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError } from '@/core/ui/estados'
import { queToca } from '@/domain/seguimiento'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { filtrarRutinas, rutinasPorZona, zonasDeDia } from '@/features/biblioteca/filtrar'
import { EQUIPOS, esEquipo, esZona, TIEMPOS, textoEquipo, textoNivel, textoZona, ZONAS, type Equipo, type Zona } from '@/features/biblioteca/modelos'
import { PantallaSimple } from '@/features/catalogo/pantalla-simple'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO } from '@/lib/fechas'
import { cn } from '@/lib/cn'
import { rutaDetalleRutina, rutaEntrenarHoy, rutaSuelto } from '../rutas'

const opcion = (elegida: boolean) =>
  cn(
    'flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[16px] border bg-superficie px-4 text-left transition-colors',
    elegida ? 'border-[1.5px] border-marca-elegido' : 'border-linea-fuerte',
  )

/** «¿Hoy otra cosa?»: zona → tiempo y equipo → las rutinas que sirven. Lo elegido queda en la dirección. */
export default function EntrenarHoy() {
  return (
    <PantallaSimple volverA="/cliente">
      <Pasos />
    </PantallaSimple>
  )
}

function lista<T extends string>(v: string | null, es: (x: string) => x is T): T[] {
  return (v ?? '').split(',').filter(es)
}

function juntar(zonas: readonly Zona[]): string {
  const t = zonas.map((z) => textoZona(z).toLowerCase())
  return t.length <= 1 ? (t[0] ?? '') : `${t.slice(0, -1).join(', ')} y ${t.at(-1)}`
}

function Pasos() {
  const [params] = useSearchParams()
  const zonas = lista(params.get('zonas'), esZona)
  const minutos = Number(params.get('min')) || null
  const equipo = params.get('equipo')
  const catalogo = useCatalogo()

  if (catalogo.isError) return <EstadoError alReintentar={() => void catalogo.refetch()} />
  if (catalogo.isPending) return <EstadoCarga etiqueta="Cargando las rutinas" />
  const sueltos = catalogo.data.sueltos
  if (!zonas.length) return <PasoZonas conteo={rutinasPorZona(sueltos)} />
  if (!minutos || !equipo || !esEquipo(equipo)) return <PasoTiempo zonas={zonas} />
  return <Resultados zonas={zonas} minutos={minutos} equipo={equipo} sueltos={sueltos} />
}

function PasoZonas({ conteo }: { conteo: Record<Zona, number> }) {
  const navegar = useNavigate()
  const [elegidas, setElegidas] = React.useState<Zona[]>([])
  const alternar = (z: Zona) => setElegidas((x) => (x.includes(z) ? x.filter((y) => y !== z) : [...x, z]))
  return (
    <section className="animate-aparecer pt-1">
      <p className="text-[13.5px] text-tinta-suave">Paso 1 de 3</p>
      <h1 className="mt-1 text-[26px] leading-tight tracking-[-0.02em]">¿Qué querés entrenar hoy?</h1>
      <p className="mt-1 text-[15px] text-tinta-suave">Podés elegir más de uno.</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        {ZONAS.filter((z) => conteo[z.id] > 0).map((z) => (
          <button key={z.id} type="button" aria-pressed={elegidas.includes(z.id)} onClick={() => alternar(z.id)} className={opcion(elegidas.includes(z.id))}>
            <span className={cn('text-[16px] font-medium', elegidas.includes(z.id) && 'text-marca-elegido')}>{z.texto}</span>
            <span className="text-[13px] whitespace-nowrap text-tinta-suave">
              {conteo[z.id]} {conteo[z.id] === 1 ? 'rutina' : 'rutinas'}
            </span>
          </button>
        ))}
      </div>
      <Boton ancho className="mt-6" disabled={!elegidas.length} onClick={() => navegar(rutaEntrenarHoy({ zonas: elegidas }))}>
        {elegidas.length ? `Seguir · ${elegidas.length} ${elegidas.length === 1 ? 'elegido' : 'elegidos'}` : 'Seguir'}
      </Boton>
    </section>
  )
}

function PasoTiempo({ zonas }: { zonas: Zona[] }) {
  const navegar = useNavigate()
  const [minutos, setMinutos] = React.useState<number | null>(null)
  const [equipo, setEquipo] = React.useState<Equipo | null>(null)
  const zonasTxt = juntar(zonas)
  return (
    <section className="animate-aparecer pt-1">
      <p className="text-[13.5px] text-tinta-suave">Paso 2 de 3 · {zonasTxt.charAt(0).toUpperCase() + zonasTxt.slice(1)}</p>
      <h1 className="mt-1 text-[26px] leading-tight tracking-[-0.02em]">¿Cuánto tiempo tenés?</h1>
      <div role="radiogroup" aria-label="Tiempo" className="mt-4 grid grid-cols-4 gap-2">
        {TIEMPOS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={minutos === m} aria-label={`${m} min`} onClick={() => setMinutos(m)}
            className={cn('flex h-16 flex-col items-center justify-center rounded-[16px] border bg-superficie', minutos === m ? 'border-[1.5px] border-marca-elegido text-marca-elegido' : 'border-linea-fuerte')}>
            <span className="text-[20px] leading-none font-semibold tabular-nums">{m}</span>
            <span className="mt-1 text-[12px] text-tinta-suave">min</span>
          </button>
        ))}
      </div>
      <h2 className="mt-7 text-[20px] font-semibold tracking-[-0.01em]">¿Con qué entrenás?</h2>
      <div role="radiogroup" aria-label="Equipo" className="mt-3 space-y-2">
        {EQUIPOS.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={equipo === e.id} onClick={() => setEquipo(e.id)} className={opcion(equipo === e.id)}>
            <span className="py-2.5">
              <span className={cn('block text-[16px] font-medium', equipo === e.id && 'text-marca-elegido')}>{e.texto}</span>
              <span className="block text-[13.5px] text-tinta-suave">{e.detalle}</span>
            </span>
          </button>
        ))}
      </div>
      <Boton ancho className="mt-6" disabled={!minutos || !equipo} onClick={() => navegar(rutaEntrenarHoy({ zonas, minutos: minutos!, equipo: equipo! }))}>
        Ver rutinas
      </Boton>
    </section>
  )
}

function Resultados({ zonas, minutos, equipo, sueltos }: { zonas: Zona[]; minutos: number; equipo: Equipo; sueltos: Parameters<typeof filtrarRutinas>[0] }) {
  const { sesion } = useSesion()
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const sesiones = useSesionesDelAlumno(cliente.data?.id)
  const resultados = filtrarRutinas(sueltos, { zonas, minutos, equipo })

  // El día que toca de su rutina, si trabaja alguna de las zonas elegidas.
  const rutina = programasEnCurso(asignaciones.data ?? [], hoyISO).find((a) => a.origen !== 'suelto')
  const toca = rutina && sesiones.data ? queToca(rutina, sesiones.data, hoy) : null
  const diaToca = toca ? rutina!.plantilla.dias.find((d) => d.id === toca.diaId) : undefined
  const sirve = diaToca && zonasDeDia(diaToca).some((z) => zonas.includes(z))

  return (
    <section className="animate-aparecer pt-1">
      <p className="text-[13.5px] text-tinta-suave">Paso 3 de 3</p>
      <h1 className="mt-1 text-[26px] leading-tight tracking-[-0.02em]">Para hoy te sirven</h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-tinta-suave">
        {[...zonas.map(textoZona), `${minutos} min`, textoEquipo(equipo)].join(' · ')}
        <Link to={rutaEntrenarHoy()} className="inline-flex h-11 items-center text-tinta underline underline-offset-4">Cambiar</Link>
      </p>

      {sirve && rutina && diaToca && toca && (
        <section aria-labelledby="titulo-profe" className="mt-4">
          <h2 id="titulo-profe" className="text-[13.5px] font-medium text-marca-elegido">
            {rutina.origen === 'socio' ? 'De tu plan' : 'De tu profe'} · día {toca.numero} de {toca.total}
          </h2>
          <Link to={rutaDetalleRutina(rutina.id, diaToca.id, hoyISO)} className="mt-1.5 flex min-h-[64px] items-center gap-3 rounded-[16px] border border-linea bg-superficie px-4 py-3 active:opacity-70">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[17px] font-semibold">{diaToca.nombre}</span>
              <span className="block truncate text-[13.5px] text-tinta-suave">{rutina.plantilla.nombre} · {diaToca.ejercicios.length} ejercicios</span>
            </span>
            <ChevronRight aria-hidden className="size-4 text-tinta-suave" />
          </Link>
        </section>
      )}

      <section aria-labelledby="titulo-del-club" className="mt-6">
        <h2 id="titulo-del-club" className="text-[20px] font-semibold tracking-[-0.02em]">Del club</h2>
        {resultados.length === 0 ? (
          <div className="mt-3 rounded-[16px] border border-linea bg-superficie p-4">
            <p className="text-[15px]">No encontramos rutinas de {juntar(zonas)} para hacer {equipo === 'sin_equipo' ? 'sin equipo' : equipo === 'mancuernas' ? 'solo con mancuernas' : 'en la sala'}.</p>
            <Link to={rutaEntrenarHoy({ zonas })} className="mt-2 inline-flex h-11 items-center text-[15px] underline underline-offset-4">Cambiar lo elegido</Link>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-linea overflow-hidden rounded-[16px] border border-linea bg-superficie">
            {resultados.map(({ item, masLarga }) => (
              <li key={item.id}>
                <Link to={rutaSuelto(item.id, hoyISO)} className="flex min-h-[64px] items-center gap-3 px-4 py-3 active:opacity-70">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-medium">{item.nombre}</span>
                    <span className="block truncate text-[13.5px] text-tinta-suave">
                      {[item.minutos ? `${item.minutos} min` : null, textoNivel(item.nivel), (item.zonas ?? []).map(textoZona).join(', ')].filter(Boolean).join(' · ')}
                    </span>
                    {masLarga && <span className="block text-[13px] text-tinta">Un poco más larga</span>}
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
