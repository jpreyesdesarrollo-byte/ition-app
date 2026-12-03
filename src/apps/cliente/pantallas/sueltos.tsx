import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { FilaOpcion, PantallaSimple } from '@/features/catalogo/pantalla-simple'
import { useCatalogo } from '@/features/catalogo/usar-catalogo'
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
      <h1 id="titulo-sueltos" className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.02em]">Hoy hacé otra cosa</h1>
      <p className="mt-2 text-[15px] text-tinta-suave">Queda registrado. Tu plan sigue donde estaba.</p>
      {sueltos.length === 0 ? (
        <div className="mt-6">
          <EstadoVacio titulo="Todavía no hay entrenamientos sueltos" texto="Cuando el club los publique, los vas a ver acá." />
        </div>
      ) : (
        <ul aria-label="Entrenamientos sueltos" className="mt-5 border-t border-linea">
          {sueltos.map((s) => (
            <li key={s.id}>
              <Link to={rutaSuelto(s.id, hoy)} className="block active:opacity-70">
                <FilaOpcion
                  titulo={s.nombre}
                  bajada={s.objetivo}
                  dato={<span className="inline-flex items-center gap-1">{s.minutos ? `${s.minutos} min` : null}<ChevronRight className="size-4" aria-hidden /></span>}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
