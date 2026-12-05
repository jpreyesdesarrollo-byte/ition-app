import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Hoja } from '@/core/ui/hoja'
import type { EjercicioAsignado } from '@/domain/modelos'
import { pasosDeTecnica } from '@/features/biblioteca/buscar'
import { fichaDeBiblioteca } from '@/features/biblioteca/destacadas'
import { textoZona } from '@/features/biblioteca/modelos'
import { useEjercicios } from '@/features/catalogo/usar-catalogo'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'
import { textoCarga, textoDescanso, textoRepeticiones } from './formato'

interface Props {
  ejercicio: EjercicioAsignado
  alCerrar: () => void
  /** La dirección de la ficha completa de la biblioteca; sin ella no se ofrece el link. */
  aFicha?: (id: string) => string
}

/**
 * Hoja del ejercicio (como la ficha F1): la foto o el video a todo el ancho con
 * el nombre encima y «Cerrar» arriba; abajo lo que indicó el entrenador en una
 * fila, cómo se hace (de la biblioteca, si está) y el link a la ficha completa.
 * Se abre desde cualquier rutina, sea o no el día de entrenar.
 */
export function FichaEjercicio({ ejercicio: e, alCerrar, aFicha }: Props) {
  const biblioteca = useEjercicios()
  const ficha = biblioteca.data ? fichaDeBiblioteca(biblioteca.data, e.ejercicio.nombre, e.ejercicio.claveFoto) : null
  const pasos = pasosDeTecnica(ficha?.tecnica ?? null)
  const carga = e.conPeso === false ? null : textoCarga(e)
  const datos: [string, string][] = [
    ['Series', String(e.series)],
    [e.medida === 'tiempo' ? 'Duración' : 'Repeticiones', textoRepeticiones(e).replace(/ repetici(ón|ones)/, '')],
    ['Descanso', textoDescanso(e.descansoSegundos)],
    ...(carga ? ([['Carga', carga]] as [string, string][]) : []),
  ]

  return (
    <Hoja
      idTitulo="titulo-ficha"
      titulo={e.ejercicio.nombre}
      alCerrar={alCerrar}
      portada={
        <DemostracionEjercicio
          key={e.id}
          claveFoto={e.ejercicio.claveFoto ?? null}
          nombre={e.ejercicio.nombre}
          portada={{
            enHoja: true,
            barra: null,
            encima: (
              <>
                {ficha && <p className="text-[12px] font-medium tracking-[0.12em] text-white/85 uppercase">{textoZona(ficha.grupo)}</p>}
                <h2 id="titulo-ficha" className="mt-1 font-display text-[34px] leading-[1.04] font-light tracking-[-0.01em] break-words [text-wrap:balance]">
                  {e.ejercicio.nombre}
                </h2>
              </>
            ),
          }}
        />
      }
    >
      <div className="space-y-6 pt-5">
        <ul aria-label="Datos del ejercicio" className="flex">
          {datos.map(([etiqueta, valor], i) => (
            <li key={etiqueta} className={i ? 'min-w-0 flex-1 border-l border-linea pl-3' : 'min-w-0 flex-1 pr-3'}>
              <span className="block text-[11.5px] text-tinta-tenue">{etiqueta}</span>
              <span className="mt-0.5 block text-[15px] leading-tight font-medium">{valor}</span>
            </li>
          ))}
        </ul>

        {pasos.length > 0 && (
          <section aria-labelledby="titulo-como-hoja">
            <h3 id="titulo-como-hoja" className="font-display text-[22px] leading-none font-normal">
              Cómo se hace
            </h3>
            <ol aria-label="Cómo se hace" className="mt-3 space-y-3">
              {pasos.map((p, i) => (
                <li key={i} className="flex gap-3.5">
                  <span className="w-6 shrink-0 font-display text-[28px] leading-none font-light text-marca-elegido tabular-nums">{i + 1}</span>
                  <span className="pt-0.5 text-[15px] leading-normal">{p}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {ficha && aFicha && (
          <Link
            to={aFicha(ficha.id)}
            className="flex h-12 items-center justify-between rounded-full border border-linea px-5 text-[15px] active:opacity-70"
          >
            Ver la ficha completa
            <ArrowRight aria-hidden className="size-5" strokeWidth={1.75} />
          </Link>
        )}
      </div>
    </Hoja>
  )
}
