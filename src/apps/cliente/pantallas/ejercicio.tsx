import { Link, useParams } from 'react-router'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { pasosDeTecnica } from '@/features/biblioteca/buscar'
import { textoEquipoEjercicio, textoNivel, textoZona } from '@/features/biblioteca/modelos'
import { PantallaSimple } from '@/features/catalogo/pantalla-simple'
import { useEjercicios } from '@/features/catalogo/usar-catalogo'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'
import { rutaEjercicios } from '../rutas'

/** Ficha de un ejercicio de la biblioteca: el video (o la foto), cómo se hace y qué tener en cuenta. */
export default function Ejercicio() {
  return (
    <PantallaSimple volverA={rutaEjercicios()}>
      <Ficha />
    </PantallaSimple>
  )
}

function Ficha() {
  const { id = '' } = useParams()
  const ejercicios = useEjercicios()
  if (ejercicios.isError) return <EstadoError alReintentar={() => void ejercicios.refetch()} />
  if (ejercicios.isPending) return <EstadoCarga etiqueta="Cargando el ejercicio" />
  const e = ejercicios.data.find((x) => x.id === id)
  if (!e) {
    return (
      <div className="mt-6">
        <EstadoVacio titulo="No encontramos ese ejercicio." texto="Puede que el club lo haya sacado de la biblioteca." />
        <Link to={rutaEjercicios()} className="mt-4 inline-flex h-11 items-center text-[15px] underline underline-offset-4">
          Ver los ejercicios
        </Link>
      </div>
    )
  }
  const pasos = pasosDeTecnica(e.tecnica)
  const otros = ejercicios.data.filter((x) => x.grupo === e.grupo && x.id !== e.id)
  return (
    <article className="animate-aparecer space-y-5 pt-1">
      <DemostracionEjercicio key={e.id} claveFoto={e.media} nombre={e.nombre} />
      <header>
        <h1 className="text-[26px] leading-tight tracking-[-0.02em]">{e.nombre}</h1>
        <p className="mt-1 text-[14.5px] text-tinta-suave">
          {[textoZona(e.grupo), e.secundarios, textoEquipoEjercicio(e.equipo), textoNivel(e.nivel)].filter(Boolean).join(' · ')}
        </p>
        {e.video && (
          <a href={e.video} target="_blank" rel="noreferrer" className="mt-2 inline-flex h-11 items-center text-[15px] underline underline-offset-4">
            Ver el video del club
          </a>
        )}
      </header>
      {pasos.length > 0 && (
        <section aria-labelledby="titulo-como">
          <h2 id="titulo-como" className="text-[18px] font-semibold">Cómo se hace</h2>
          <ol aria-label="Cómo se hace" className="mt-2 divide-y divide-linea border-y border-linea">
            {pasos.map((p, i) => (
              <li key={i} className="flex gap-3 py-3 text-[15px] leading-snug">
                <span className="w-5 shrink-0 font-semibold text-marca-elegido tabular-nums">{i + 1}</span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {e.cuidado && (
        <section aria-labelledby="titulo-cuidado">
          <h2 id="titulo-cuidado" className="text-[18px] font-semibold">A tener en cuenta</h2>
          <p className="mt-2 text-[15px] leading-snug">{e.cuidado}</p>
        </section>
      )}
      {otros.length > 0 && (
        <Link to={rutaEjercicios({ zona: e.grupo })} className="flex h-12 items-center justify-between border-y border-linea text-[15px] active:opacity-70">
          Ver los otros {otros.length} de {textoZona(e.grupo).toLowerCase()}
          <span aria-hidden>›</span>
        </Link>
      )}
    </article>
  )
}
