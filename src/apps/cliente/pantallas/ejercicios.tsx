import { ChevronRight, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { buscarEjercicios } from '@/features/biblioteca/buscar'
import { EQUIPOS, esEquipo, esZona, textoEquipoEjercicio, textoZona, ZONAS } from '@/features/biblioteca/modelos'
import { EncabezadoEntrenar } from '@/features/biblioteca/pestanas-entrenar'
import { useEjercicios } from '@/features/catalogo/usar-catalogo'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { rutaEjercicio, rutaEjercicios, rutaEntrenamientos } from '../rutas'

const NIVELES = [
  { id: 'inicial', texto: 'Inicial' },
  { id: 'intermedio', texto: 'Intermedio' },
  { id: 'avanzado', texto: 'Avanzado' },
]

const campo = 'h-11 min-w-0 rounded-full border border-linea-fuerte bg-superficie px-3 text-[14px] outline-none focus:border-marca-elegido'

/**
 * Entrenar › Ejercicios: la biblioteca del club con buscador (sin tildes, con
 * sinónimos como «bíceps» o «abdominales») y filtros. La búsqueda queda en la
 * dirección, así volver desde una ficha la conserva.
 */
export default function Ejercicios() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const zona = params.get('zona') ?? ''
  const equipo = params.get('equipo') ?? ''
  const nivel = params.get('nivel') ?? ''
  const conVideo = params.get('video') === '1'
  const ejercicios = useEjercicios()

  const poner = (clave: string, valor: string) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (valor) n.set(clave, valor)
        else n.delete(clave)
        return n
      },
      { replace: true },
    )

  const lista = ejercicios.data
    ? buscarEjercicios(ejercicios.data, q, {
        ...(esZona(zona) ? { zona } : {}),
        ...(esEquipo(equipo) ? { equipo } : {}),
        ...(nivel ? { nivel } : {}),
        conVideo,
      })
    : []
  const sobre = q.trim() ? `«${q.trim()}»` : esZona(zona) ? textoZona(zona).toLowerCase() : null

  return (
    <div className="space-y-5">
      <EncabezadoEntrenar rutinas={rutaEntrenamientos()} ejercicios={rutaEjercicios()} />
      <label className="relative block">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-tinta-tenue" />
        <input
          type="search"
          aria-label="Buscar ejercicio o músculo"
          placeholder="Buscar ejercicio o músculo"
          value={q}
          onChange={(e) => poner('q', e.target.value)}
          className="h-11 w-full rounded-full border border-linea-fuerte bg-superficie pr-4 pl-10 text-[15px] outline-none focus:border-marca-elegido"
        />
      </label>
      <div className="grid grid-cols-3 gap-2">
        <select aria-label="Zona" value={zona} onChange={(e) => poner('zona', e.target.value)} className={campo}>
          <option value="">Zona</option>
          {ZONAS.map((z) => <option key={z.id} value={z.id}>{z.texto}</option>)}
        </select>
        <select aria-label="Equipo" value={equipo} onChange={(e) => poner('equipo', e.target.value)} className={campo}>
          <option value="">Equipo</option>
          {EQUIPOS.map((x) => <option key={x.id} value={x.id}>{x.texto}</option>)}
        </select>
        <select aria-label="Nivel" value={nivel} onChange={(e) => poner('nivel', e.target.value)} className={campo}>
          <option value="">Nivel</option>
          {NIVELES.map((x) => <option key={x.id} value={x.id}>{x.texto}</option>)}
        </select>
      </div>
      <label className="flex h-11 items-center gap-3 text-[15px]">
        <input type="checkbox" checked={conVideo} onChange={(e) => poner('video', e.target.checked ? '1' : '')} className="size-5 accent-[var(--marca-elegido)]" />
        Solo con video
      </label>

      {ejercicios.isError ? (
        <EstadoError alReintentar={() => void ejercicios.refetch()} />
      ) : ejercicios.isPending ? (
        <EstadoCarga etiqueta="Cargando los ejercicios" />
      ) : (
        <section aria-labelledby="titulo-ejercicios" className="animate-aparecer">
          <p id="titulo-ejercicios" className="text-[14px] text-tinta-suave">
            {lista.length} {lista.length === 1 ? 'ejercicio' : 'ejercicios'}{sobre ? ` para ${sobre}` : ''}
          </p>
          {lista.length === 0 ? (
            <div className="mt-3">
              <EstadoVacio titulo="No encontramos ejercicios" texto="Probá con otra palabra o sacá algún filtro." />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-linea overflow-hidden rounded-[16px] border border-linea bg-superficie">
              {lista.map((e) => (
                <li key={e.id}>
                  <Link to={rutaEjercicio(e.id)} className="flex min-h-[64px] items-center gap-3 px-3 py-2.5 active:opacity-70">
                    <MiniaturaEjercicio claveFoto={e.media} nombre={e.nombre} soloIcono className="size-12 shrink-0 rounded-[10px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15.5px] font-medium">{e.nombre}</span>
                      <span className="block truncate text-[13px] text-tinta-suave">
                        {textoZona(e.grupo)} · {textoEquipoEjercicio(e.equipo)}{e.media || e.video ? '' : ' · sin video'}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-tinta-suave" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
