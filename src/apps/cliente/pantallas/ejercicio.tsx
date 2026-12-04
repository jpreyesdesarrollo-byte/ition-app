import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { pasosDeTecnica } from '@/features/biblioteca/buscar'
import { enTuRutina } from '@/features/biblioteca/destacadas'
import { textoEquipoEjercicio, textoNivel, textoZona, type EjercicioBiblioteca } from '@/features/biblioteca/modelos'
import { useEjercicios } from '@/features/catalogo/usar-catalogo'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { textoDescanso, textoRepeticiones } from '@/features/ejercicios/formato'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { TarjetaFoto } from '@/features/imagenes/tarjeta-foto'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'
import { aFechaISO } from '@/lib/fechas'
import { rutaDetalleRutina, rutaEjercicio, rutaEjercicios } from '../rutas'

/**
 * Ficha de un ejercicio de la biblioteca (lienzo F1): la foto o el video a
 * todo el ancho con el nombre encima, los datos en una fila, cómo se hace,
 * qué tener en cuenta, dónde está en tu rutina y los otros de la misma zona.
 */
export default function Ejercicio() {
  const enLinea = useEnLinea()
  const { pathname, key } = useLocation()
  const navegar = useNavigate()
  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const volver = () => (key !== 'default' ? navegar(-1) : navegar(rutaEjercicios()))
  return (
    <div className="min-h-dvh bg-superficie">
      <div className="mx-auto max-w-[480px] px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        {!enLinea && <AvisoSinConexion />}
        <LimiteErrores clave={pathname}>
          <Ficha alVolver={volver} />
        </LimiteErrores>
      </div>
    </div>
  )
}

function BotonVolver({ alVolver, sobreFoto }: { alVolver: () => void; sobreFoto?: boolean }) {
  return (
    <button
      type="button"
      onClick={alVolver}
      aria-label="Volver"
      className={
        sobreFoto
          ? 'flex size-11 items-center justify-center rounded-full border border-white/50 text-white transition-transform active:scale-95'
          : '-ml-2 flex size-11 items-center justify-center rounded-full text-tinta transition-transform active:scale-95'
      }
    >
      <ChevronLeft className="size-5" strokeWidth={2} />
    </button>
  )
}

function Ficha({ alVolver }: { alVolver: () => void }) {
  const { id = '' } = useParams()
  const ejercicios = useEjercicios()
  const sinFicha = (contenido: React.ReactNode) => (
    <div className="pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <BotonVolver alVolver={alVolver} />
      {contenido}
    </div>
  )
  if (ejercicios.isError) return sinFicha(<EstadoError alReintentar={() => void ejercicios.refetch()} />)
  if (ejercicios.isPending) return sinFicha(<EstadoCarga etiqueta="Cargando el ejercicio" />)
  const e = ejercicios.data.find((x) => x.id === id)
  if (!e) {
    return sinFicha(
      <div className="mt-6">
        <EstadoVacio titulo="No encontramos ese ejercicio." texto="Puede que el club lo haya sacado de la biblioteca." />
        <Link to={rutaEjercicios()} className="mt-4 inline-flex h-11 items-center text-[15px] underline underline-offset-4">
          Ver los ejercicios
        </Link>
      </div>,
    )
  }
  const otros = ejercicios.data.filter((x) => x.grupo === e.grupo && x.id !== e.id)
  return <Contenido key={e.id} e={e} otros={otros} alVolver={alVolver} />
}

function Contenido({ e, otros, alVolver }: { e: EjercicioBiblioteca; otros: EjercicioBiblioteca[]; alVolver: () => void }) {
  const pasos = pasosDeTecnica(e.tecnica)
  const zona = textoZona(e.grupo)
  const datos: [string, string][] = (
    [
      ['Zona', zona],
      ['También', e.secundarios],
      ['Equipo', textoEquipoEjercicio(e.equipo)],
      ['Nivel', textoNivel(e.nivel)],
    ] as [string, string | null | undefined][]
  ).filter((d): d is [string, string] => !!d[1])

  return (
    <article className="animate-aparecer">
      <DemostracionEjercicio
        claveFoto={e.media}
        nombre={e.nombre}
        portada={{
          barra: <BotonVolver alVolver={alVolver} sobreFoto />,
          encima: (
            <>
              <p className="text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{zona}</p>
              <h1 className="mt-1 font-display text-[42px] leading-[1.02] font-light tracking-[-0.01em] break-words [text-wrap:balance]">{e.nombre}</h1>
            </>
          ),
        }}
      />
      <div className="relative -mx-4 -mt-7 space-y-7 rounded-t-[28px] bg-superficie px-5 pt-6">
        <ul aria-label="Datos del ejercicio" className="flex">
          {datos.map(([etiqueta, valor], i) => (
            <li key={etiqueta} className={i ? 'min-w-0 flex-1 border-l border-linea pl-3' : 'min-w-0 flex-1 pr-3'}>
              <span className="block text-[11.5px] text-tinta-tenue">{etiqueta}</span>
              <span className="mt-0.5 block text-[14px] leading-tight font-medium">{valor}</span>
            </li>
          ))}
        </ul>

        {e.video && (
          <a href={e.video} target="_blank" rel="noreferrer" className="-mt-3 inline-flex h-11 items-center text-[15px] underline underline-offset-4">
            Ver el video del club
          </a>
        )}

        {pasos.length > 0 && (
          <section aria-labelledby="titulo-como">
            <h2 id="titulo-como" className="font-display text-[24px] leading-none font-normal">
              Cómo se hace
            </h2>
            <ol aria-label="Cómo se hace" className="mt-3 space-y-3">
              {pasos.map((p, i) => (
                <li key={i} className="flex gap-3.5">
                  <span className="w-6 shrink-0 font-display text-[32px] leading-none font-light text-marca-elegido tabular-nums">{i + 1}</span>
                  <span className="pt-0.5 text-[16px] leading-normal">{p}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {e.cuidado && (
          <section aria-labelledby="titulo-cuidado">
            <h2 id="titulo-cuidado" className="text-[15px] font-semibold">
              A tener en cuenta
            </h2>
            <p className="mt-1.5 text-[15px] leading-snug">{e.cuidado}</p>
          </section>
        )}

        <EnTuRutina e={e} />

        {otros.length > 0 && (
          <section aria-labelledby="titulo-otros">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-otros" className="font-display text-[24px] leading-none font-normal">
                Otros de {zona.toLowerCase()}
              </h2>
              <Link to={rutaEjercicios({ zona: e.grupo })} className="text-[13.5px] text-tinta-suave underline-offset-4 hover:underline">
                Ver los {otros.length}
              </Link>
            </div>
            <ul className="-mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
              {otros.slice(0, 8).map((o) => (
                <li key={o.id} className="shrink-0">
                  <Link to={rutaEjercicio(o.id)} className="block active:opacity-80">
                    <TarjetaFoto claveFoto={o.media} className="h-[170px] w-[150px] rounded-[18px]">
                      <span data-varias-lineas className="line-clamp-2 block text-[15px] leading-tight font-semibold">{o.nombre}</span>
                      <span className="mt-0.5 block text-[12px] text-white/85">
                        {[textoEquipoEjercicio(o.equipo), textoNivel(o.nivel)].filter(Boolean).join(' · ')}
                      </span>
                    </TarjetaFoto>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  )
}

/** «Está en tu rutina»: el día de tu rutina vigente que tiene este ejercicio, con lo que te toca hacer. */
function EnTuRutina({ e }: { e: EjercicioBiblioteca }) {
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const [hoy] = React.useState(() => aFechaISO(new Date()))
  const enCurso = programasEnCurso(asignaciones.data ?? [], hoy)
  const rutina = enCurso.find((a) => a.origen !== 'socio') ?? enCurso.find((a) => a.origen === 'socio')
  const donde = rutina ? enTuRutina(rutina, e.nombre) : null
  if (!rutina || !donde) return null
  const { item } = donde
  return (
    <Link
      to={rutaDetalleRutina(rutina.id, donde.diaId, hoy)}
      className="flex items-center gap-3 rounded-[18px] border border-linea bg-superficie px-4 py-3.5 active:opacity-70"
    >
      <MiniaturaEjercicio claveFoto={e.media} nombre={e.nombre} soloIcono className="size-11 shrink-0 rounded-[12px]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-semibold text-marca-elegido">Está en tu rutina</span>
        <span className="block truncate text-[15px] font-medium">
          {donde.diaNombre} · día {donde.numero} de {donde.total}
        </span>
        <span className="block truncate text-[12.5px] text-tinta-suave">
          {item.series} × {textoRepeticiones(item)} · {textoDescanso(item.descansoSegundos)} de descanso
        </span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
    </Link>
  )
}
