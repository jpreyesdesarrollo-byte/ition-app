import * as React from 'react'
import { Search, TriangleExclamationPoint } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { EstadoCarga, EstadoError } from '@/core/ui/estados'
import type { MovimientoBiblioteca, TipoMovimiento } from '@/domain/hibrido/modelos'
import { ETIQUETA_TIPO_MOVIMIENTO, filtrarMovimientos, movimientoPorId } from '@/domain/hibrido/movimientos'
import { MiniaturaMovimiento } from '@/features/hibrido/constructor/selector-movimientos'
import { Selector } from '@/features/hibrido/constructor/campos'
import { FichaMovimiento } from '@/features/hibrido/ficha-movimiento'
import { fotoDeMovimiento } from '@/features/hibrido/fotos'
import { fotoDeEjercicio } from '@/features/imagenes/biblioteca'
import { n } from '@/features/hibrido/formato'
import { useBiblioteca } from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'

const TIPOS: (TipoMovimiento | 'todos')[] = ['todos', 'carrera', 'ergometro', 'estacion', 'fuerza', 'movilidad']

const ESTADO_FOTO = {
  lista: null,
  revisar_recurso: 'Foto provisional',
  fase_parcial: 'Solo fase de salto',
} as const

/** Biblioteca de movimientos: la híbrida (con sus fotos y su estado) y la general. */
export default function BibliotecaHibrida() {
  const biblioteca = useBiblioteca()
  const [params, setParams] = useSearchParams()
  const [texto, setTexto] = React.useState('')
  const [tipo, setTipo] = React.useState<TipoMovimiento | 'todos'>('todos')
  const [equipo, setEquipo] = React.useState('todos')
  const cerrar = React.useCallback(() => setParams({}, { replace: true }), [setParams])

  if (biblioteca.isError) return <EstadoError alReintentar={() => void biblioteca.refetch()} />
  if (biblioteca.isPending) return <EstadoCarga />

  const equipos = ['todos', ...[...new Set(biblioteca.data.flatMap((m) => m.equipamiento))].sort((a, b) => a.localeCompare(b, 'es'))]
  const lista = filtrarMovimientos(biblioteca.data, { texto, tipo: tipo === 'todos' ? null : tipo, equipamiento: equipo === 'todos' ? null : equipo })
  const abierto = params.get('m') ? movimientoPorId(biblioteca.data, params.get('m')!) : undefined
  const grupos = [
    { titulo: 'Biblioteca híbrida', texto: 'Carrera, las ocho estaciones y movimientos de entrada en calor.', items: lista.filter((m) => m.origen === 'hibrido') },
    { titulo: 'Ejercicios generales', texto: 'Los de las rutinas tradicionales.', items: lista.filter((m) => m.origen === 'general') },
  ]

  return (
    <div>
      <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">Biblioteca</h1>
      <p className="mt-1 text-[15px] text-tinta-suave">Movimientos para armar las sesiones. Las distancias de competencia son solo una referencia.</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="flex h-10 w-full max-w-[320px] items-center gap-2 rounded-[10px] border border-linea-fuerte px-3 focus-within:border-tinta">
          <Search aria-hidden className="size-4 text-tinta-suave" strokeWidth={1.8} />
          <span className="sr-only">Buscar por nombre</span>
          <input type="search" value={texto} onChange={(ev) => setTexto(ev.currentTarget.value)} placeholder="Buscar por nombre" className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none" />
        </label>
        <div role="radiogroup" aria-label="Tipo" className="flex flex-wrap gap-1">
          {TIPOS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tipo === t}
              onClick={() => setTipo(t)}
              className={cn('h-9 rounded-full px-3.5 text-[13.5px]', tipo === t ? 'bg-tinta text-tinta-invertida' : 'bg-tarjeta')}
            >
              {t === 'todos' ? 'Todos' : ETIQUETA_TIPO_MOVIMIENTO[t]}
            </button>
          ))}
        </div>
        <Selector etiqueta="Equipamiento" oculta valor={equipo} opciones={equipos.map((e) => ({ valor: e, texto: e === 'todos' ? 'Todo el equipamiento' : e }))} alCambiar={setEquipo} className="w-[220px]" />
      </div>

      {grupos.map(
        (g) =>
          g.items.length > 0 && (
            <section key={g.titulo} className="mt-8">
              <h2 className="text-[18px] font-semibold">{g.titulo}</h2>
              <p className="text-[13.5px] text-tinta-suave">{g.texto}</p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {g.items.map((m) => (
                  <li key={m.id}>
                    <Tarjeta m={m} alAbrir={() => setParams({ m: m.id })} />
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
      {lista.length === 0 && <p className="mt-10 text-[14.5px] text-tinta-suave">No hay movimientos con esos filtros.</p>}

      {abierto && <FichaMovimiento movimiento={abierto} alCerrar={cerrar} />}
    </div>
  )
}

function Tarjeta({ m, alAbrir }: { m: MovimientoBiblioteca; alAbrir: () => void }) {
  const foto = m.origen === 'hibrido' ? fotoDeMovimiento(m.id) : null
  const aviso = foto ? ESTADO_FOTO[foto.estado] : null
  const ref = m.referenciaCompetencia
  return (
    <button type="button" onClick={alAbrir} className="block w-full overflow-hidden rounded-[16px] border border-linea text-left transition-colors hover:border-linea-fuerte">
      <MiniaturaMovimiento m={m} className="w-full [&_img]:rounded-none" />
      <div className="px-4 pt-3 pb-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[16px] leading-tight font-semibold">{m.nombre}</h3>
          {aviso && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-tarjeta px-2 py-0.5 text-[11.5px] font-medium text-aviso">
              <TriangleExclamationPoint aria-hidden className="size-3" strokeWidth={2.2} />
              {aviso}
            </span>
          )}
        </div>
        <p className="mt-1 text-[13px] text-tinta-suave">
          {ETIQUETA_TIPO_MOVIMIENTO[m.tipo]} · {m.equipamiento.join(', ')}
        </p>
        {ref && (
          <p className="mt-1 text-[12.5px] text-tinta-tenue">
            Competencia: {n(ref.valor)} {ref.unidad === 'm' ? 'm' : 'reps'}
            {ref.tramos ? ` × ${ref.tramos}` : ''}
          </p>
        )}
        <p className="mt-1 text-[12.5px] text-tinta-tenue">{m.videoUrl || fotoDeEjercicio(m.claveFoto, 'masculina')?.video ? 'Con video' : 'Video pendiente'}</p>
      </div>
    </button>
  )
}
