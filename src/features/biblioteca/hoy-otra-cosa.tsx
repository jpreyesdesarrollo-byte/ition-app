import { Link } from 'react-router'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'
import { rutinasPorZona } from './filtrar'
import { ZONAS, type Zona } from './modelos'
import { ZONA_FOTO } from './zona-foto'

/**
 * «¿Hoy otra cosa?» en Inicio: las zonas con más rutinas del club (hasta cuatro, en fotos que se deslizan) abren
 * el paso 2 con esa zona; «Ver todo», el paso 1. Sin catálogo no se muestra.
 */
export function HoyOtraCosa({ aZona, aTodo }: { aZona: (z: Zona) => string; aTodo: string }) {
  const catalogo = useCatalogo()
  if (!catalogo.data) return null
  const conteo = rutinasPorZona(catalogo.data.sueltos)
  const top = ZONAS.filter((z) => conteo[z.id] > 0)
    .sort((a, b) => conteo[b.id] - conteo[a.id])
    .slice(0, 4)
  if (!top.length) return null
  return (
    <section aria-labelledby="titulo-otra-cosa">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-otra-cosa" className="text-[20px] font-semibold tracking-[-0.02em]">
          ¿Hoy otra cosa?
        </h2>
        <Link to={aTodo} className="inline-flex h-11 items-center text-[15px] text-tinta underline underline-offset-4">
          Ver todo
        </Link>
      </div>
      <ul className="-mx-4 mt-1 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {top.map((z) => (
          <li key={z.id} className="w-[124px] shrink-0 snap-start">
            <Link to={aZona(z.id)} className="block rounded-[16px] active:opacity-80">
              <FotoDeEntrenamiento
                categoria={ZONA_FOTO[z.id]}
                fotoPropia={null}
                alt=""
                decorativa
                sizes="124px"
                velo
                className="flex aspect-[4/5] flex-col justify-end rounded-[16px] p-3 text-white"
              >
                <span className="block truncate text-[16px] font-semibold">{z.texto}</span>
                <span className="block text-[13px] text-white/85">
                  {conteo[z.id]} {conteo[z.id] === 1 ? 'rutina' : 'rutinas'}
                </span>
              </FotoDeEntrenamiento>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
