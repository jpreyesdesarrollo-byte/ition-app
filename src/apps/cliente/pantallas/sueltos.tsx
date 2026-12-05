import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { PantallaSimple } from '@/features/catalogo/pantalla-simple'
import type { ItemCatalogo } from '@/features/catalogo/convertir'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
import { textoNivel } from '@/features/biblioteca/modelos'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { aFechaISO } from '@/lib/fechas'
import { rutaSuelto } from '../rutas'

/** «¿Hoy querés hacer otra cosa?»: entrenamientos de una sesión, para cualquier socio. */
export default function Sueltos() {
  return (
    <PantallaSimple volverA="/cliente">
      <Lista />
    </PantallaSimple>
  )
}

function Lista() {
  const catalogo = useCatalogo()
  const hoy = aFechaISO(new Date())
  if (catalogo.isError) return <EstadoError alReintentar={() => void catalogo.refetch()} />
  if (catalogo.isPending) return <EstadoCarga etiqueta="Cargando los entrenamientos" />
  const sueltos = catalogo.data.sueltos
  return (
    <section aria-labelledby="titulo-sueltos" className="animate-aparecer">
      <h1 id="titulo-sueltos" className="mt-2 font-display text-[36px] leading-tight font-normal">Hoy hacé otra cosa</h1>
      <p className="mt-2 text-[15px] text-tinta-suave">Queda registrado. Tu plan sigue donde estaba.</p>
      {sueltos.length === 0 ? (
        <div className="mt-6">
          <EstadoVacio titulo="Todavía no hay entrenamientos sueltos" texto="Cuando el club los publique, los vas a ver acá." />
        </div>
      ) : (
        <ul aria-label="Entrenamientos sueltos" className="mt-5 divide-y divide-linea border-y border-linea">
          {sueltos.map((s) => (
            <li key={s.id}>
              <Link to={rutaSuelto(s.id, hoy)} className="flex min-h-[76px] items-center gap-3 py-2.5 active:opacity-70">
                <MiniaturaEjercicio claveFoto={fotoDe(s)} nombre={s.nombre} soloIcono className="size-14 shrink-0 rounded-[12px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium">{s.nombre}</span>
                  <span className="mt-0.5 block truncate text-[13.5px] text-tinta-suave">
                    {[s.minutos ? `${s.minutos} min` : null, textoNivel(s.nivel), s.objetivo].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** La foto de una rutina del club: la de su primer ejercicio que tenga. */
function fotoDe(s: ItemCatalogo): string | null {
  return s.dias.flatMap((d) => d.items).find((i) => i.media)?.media ?? null
}
