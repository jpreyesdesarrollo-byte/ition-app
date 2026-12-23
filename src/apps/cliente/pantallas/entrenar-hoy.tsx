import * as React from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga, EstadoError } from '@/core/ui/estados'
import type { CategoriaEntrenamiento } from '@/domain/modelos'
import { queToca } from '@/domain/seguimiento'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { filtrarRutinas, rutinasPorZona, zonasDeDia } from '@/features/biblioteca/filtrar'
import { EQUIPOS, esEquipo, esZona, TIEMPOS, textoEquipo, textoNivel, textoZona, ZONAS, type Equipo, type Zona } from '@/features/biblioteca/modelos'
import { BotonPaso, claseOpcionPaso, PantallaPaso } from '@/features/biblioteca/pantalla-paso'
import { ZONA_FOTO } from '@/features/biblioteca/zona-foto'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { useSesionesDelAlumno } from '@/features/sesiones/usar-sesiones-del-alumno'
import { aFechaISO } from '@/lib/fechas'
import { cn } from '@/lib/cn'
import { rutaDetalleRutina, rutaEntrenarHoy, rutaSuelto } from '../rutas'

/** «¿Hoy otra cosa?»: zona → tiempo y equipo → las rutinas que sirven. Lo elegido queda en la dirección. */
export default function EntrenarHoy() {
  const [params] = useSearchParams()
  const zonas = lista(params.get('zonas'), esZona)
  const minutos = Number(params.get('min')) || null
  const equipo = params.get('equipo')
  const catalogo = useCatalogo()
  const categoria = zonas[0] ? ZONA_FOTO[zonas[0]] : 'fuerza-cuerpo-completo'

  if (catalogo.isError || catalogo.isPending) {
    return (
      <PantallaPaso volverA="/cliente" categoria={categoria} paso={1} total={3}>
        <div className="pt-10 text-white [&_*]:text-white">
          {catalogo.isError ? <EstadoError alReintentar={() => void catalogo.refetch()} /> : <EstadoCarga etiqueta="Cargando las rutinas" />}
        </div>
      </PantallaPaso>
    )
  }
  const sueltos = catalogo.data.sueltos
  if (!zonas.length) return <PasoZonas conteo={rutinasPorZona(sueltos)} minutos={minutos} />
  if (!minutos || !equipo || !esEquipo(equipo)) return <PasoTiempo zonas={zonas} categoria={categoria} minutos={minutos} />
  return <Resultados zonas={zonas} minutos={minutos} equipo={equipo} sueltos={sueltos} categoria={categoria} />
}

function lista<T extends string>(v: string | null, es: (x: string) => x is T): T[] {
  return (v ?? '').split(',').filter(es)
}

function juntar(zonas: readonly Zona[]): string {
  const t = zonas.map((z) => textoZona(z).toLowerCase())
  return t.length <= 1 ? (t[0] ?? '') : `${t.slice(0, -1).join(', ')} y ${t.at(-1)}`
}

function Titulo({ paso, texto, children }: { paso: string; texto: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mt-7">
      <p className="text-[13px] text-white/75">{paso}</p>
      <h1 className="mt-1.5 text-[34px] leading-[1.1] font-light tracking-[-0.01em] text-white">{texto}</h1>
      {children}
    </div>
  )
}

/** Desde Inicio se puede empezar por el tiempo («¿Cuánto tiempo tenés hoy?»): queda en `min` y se recuerda. */
function PasoZonas({ conteo, minutos }: { conteo: Record<Zona, number>; minutos: number | null }) {
  const navegar = useNavigate()
  const [elegidas, setElegidas] = React.useState<Zona[]>([])
  const alternar = (z: Zona) => setElegidas((x) => (x.includes(z) ? x.filter((y) => y !== z) : [...x, z]))
  const categoria = elegidas[0] ? ZONA_FOTO[elegidas[0]] : 'fuerza-cuerpo-completo'
  return (
    <PantallaPaso
      volverA="/cliente"
      categoria={categoria}
      paso={1}
      total={3}
      pie={
        <BotonPaso disabled={!elegidas.length} onClick={() => navegar(rutaEntrenarHoy({ zonas: elegidas, ...(minutos ? { minutos } : {}) }))}>
          {elegidas.length ? `Seguir · ${elegidas.length} ${elegidas.length === 1 ? 'elegido' : 'elegidos'}` : 'Seguir'}
        </BotonPaso>
      }
    >
      <section className="animate-aparecer">
        <Titulo paso={minutos ? `Paso 1 de 3 · ${minutos} min` : 'Paso 1 de 3'} texto="¿Qué querés entrenar hoy?">
          <p className="mt-2 text-[15px] text-white/75">Podés elegir más de uno.</p>
        </Titulo>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {ZONAS.filter((z) => conteo[z.id] > 0).map((z) => {
            const elegida = elegidas.includes(z.id)
            return (
              <button key={z.id} type="button" data-tacto="seleccion" aria-pressed={elegida} onClick={() => alternar(z.id)} className={cn('flex min-h-[58px] items-center justify-between gap-2 px-3.5', claseOpcionPaso(elegida))}>
                <span className="text-[16px] font-medium">{z.texto}</span>
                <span className={cn('text-[12px] whitespace-nowrap', elegida ? 'text-tinta-suave' : 'text-white/70')}>
                  {conteo[z.id]} {conteo[z.id] === 1 ? 'rutina' : 'rutinas'}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </PantallaPaso>
  )
}

function PasoTiempo({ zonas, categoria, minutos: elegido }: { zonas: Zona[]; categoria: CategoriaEntrenamiento; minutos: number | null }) {
  const navegar = useNavigate()
  const [minutos, setMinutos] = React.useState<number | null>(elegido)
  const [equipo, setEquipo] = React.useState<Equipo | null>(null)
  const zonasTxt = juntar(zonas)
  return (
    <PantallaPaso
      volverA="/cliente"
      categoria={categoria}
      paso={2}
      total={3}
      pie={
        <BotonPaso disabled={!minutos || !equipo} onClick={() => navegar(rutaEntrenarHoy({ zonas, minutos: minutos!, equipo: equipo! }))}>
          Ver rutinas
        </BotonPaso>
      }
    >
      <section className="animate-aparecer">
        <Titulo paso={`Paso 2 de 3 · ${zonasTxt.charAt(0).toUpperCase() + zonasTxt.slice(1)}`} texto="¿Cuánto tiempo tenés?" />
        <div role="radiogroup" aria-label="Tiempo" className="mt-6 grid grid-cols-4 gap-2">
          {TIEMPOS.map((m) => (
            <button key={m} type="button" data-tacto="seleccion" role="radio" aria-checked={minutos === m} aria-label={`${m} min`} onClick={() => setMinutos(m)}
              className={cn('flex h-[72px] flex-col items-center justify-center', claseOpcionPaso(minutos === m))}>
              <span className="font-display text-[26px] leading-none tabular-nums">{m}</span>
              <span className={cn('mt-1 text-[12px]', minutos === m ? 'text-tinta-suave' : 'text-white/70')}>min</span>
            </button>
          ))}
        </div>
        <h2 className="mt-8 font-display text-[24px] font-light text-white">¿Con qué entrenás?</h2>
        <div role="radiogroup" aria-label="Equipo" className="mt-3 space-y-2.5">
          {EQUIPOS.map((e) => (
            <button key={e.id} type="button" data-tacto="seleccion" role="radio" aria-checked={equipo === e.id} onClick={() => setEquipo(e.id)}
              className={cn('flex min-h-[66px] w-full items-center justify-between gap-3 px-4 py-3', claseOpcionPaso(equipo === e.id))}>
              <span>
                <span className="block text-[16px] font-medium">{e.texto}</span>
                <span className={cn('block text-[13.5px]', equipo === e.id ? 'text-tinta-suave' : 'text-white/72')}>{e.detalle}</span>
              </span>
              {equipo === e.id && <Check aria-hidden className="size-[18px] shrink-0 text-marca-elegido" strokeWidth={2.5} />}
            </button>
          ))}
        </div>
      </section>
    </PantallaPaso>
  )
}

function Resultados({ zonas, minutos, equipo, sueltos, categoria }: { zonas: Zona[]; minutos: number; equipo: Equipo; sueltos: Parameters<typeof filtrarRutinas>[0]; categoria: CategoriaEntrenamiento }) {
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
    <PantallaPaso volverA="/cliente" categoria={categoria} paso={3} total={3}>
      <section className="animate-aparecer">
        <Titulo paso="Paso 3 de 3" texto="Para hoy te sirven" />
        <p className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-[13.5px] text-white/80">
          <span>{[...zonas.map(textoZona), `${minutos} min`, textoEquipo(equipo)].join(' · ')}</span>
          <Link to={rutaEntrenarHoy()} className="inline-flex h-11 items-center text-white underline underline-offset-4">Cambiar</Link>
        </p>

        {sirve && rutina && diaToca && toca && (
          <section aria-labelledby="titulo-profe" className="mt-2">
            <h2 id="titulo-profe" className="mx-1 mb-2 text-[12px] font-medium tracking-[0.1em] text-white/75 uppercase">
              {rutina.origen === 'socio' ? 'De tu plan' : 'De tu profe'} · día {toca.numero} de {toca.total}
            </h2>
            <Link to={rutaDetalleRutina(rutina.id, diaToca.id, hoyISO)} className="flex min-h-[72px] items-center gap-3 rounded-[18px] bg-white px-4 py-3 text-tinta active:opacity-80">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[22px]">{diaToca.nombre}</span>
                <span className="block truncate text-[13.5px] text-tinta-suave">{rutina.plantilla.nombre} · {diaToca.ejercicios.length} ejercicios</span>
              </span>
              <ChevronRight aria-hidden className="size-4 text-tinta-suave" />
            </Link>
          </section>
        )}

        <section aria-labelledby="titulo-del-club" className="mt-6">
          <h2 id="titulo-del-club" className="mx-1 mb-2 text-[12px] font-medium tracking-[0.1em] text-white/75 uppercase">Del club</h2>
          {resultados.length === 0 ? (
            <div className="rounded-[18px] border border-white/30 bg-white/[.12] p-4 backdrop-blur-md">
              <p className="text-[15px]">No encontramos rutinas de {juntar(zonas)} para hacer {equipo === 'sin_equipo' ? 'sin equipo' : equipo === 'mancuernas' ? 'solo con mancuernas' : 'en la sala'}.</p>
              <Link to={rutaEntrenarHoy({ zonas })} className="mt-2 inline-flex h-11 items-center text-[15px] underline underline-offset-4">Cambiar lo elegido</Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[.18] overflow-hidden rounded-[18px] border border-white/30 bg-white/[.12] backdrop-blur-md">
              {resultados.map(({ item, masLarga }) => (
                <li key={item.id}>
                  <Link to={rutaSuelto(item.id, hoyISO)} className="flex min-h-[64px] items-center gap-3 px-4 py-3 active:bg-white/10">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15.5px] font-medium">{item.nombre}</span>
                      <span className="block truncate text-[13px] text-white/72">
                        {[item.minutos ? `${item.minutos} min` : null, textoNivel(item.nivel), (item.zonas ?? []).map(textoZona).join(', ')].filter(Boolean).join(' · ')}
                      </span>
                      {masLarga && <span className="block text-[13px] text-white">Un poco más larga</span>}
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-white/70" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </PantallaPaso>
  )
}
