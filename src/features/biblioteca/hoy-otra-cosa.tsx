import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { rutinasPorZona } from './filtrar'
import { ZONAS, type Zona } from './modelos'

/**
 * «¿Hoy otra cosa?» en Inicio: las cuatro zonas con más rutinas del club abren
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
      <ul className="mt-1 grid grid-cols-2 gap-2">
        {top.map((z) => (
          <li key={z.id}>
            <Link
              to={aZona(z.id)}
              className="flex min-h-[56px] items-center justify-between gap-2 rounded-[16px] border border-linea bg-superficie px-4 active:opacity-70"
            >
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-medium">{z.texto}</span>
                <span className="block text-[13px] text-tinta-suave">
                  {conteo[z.id]} {conteo[z.id] === 1 ? 'rutina' : 'rutinas'}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
