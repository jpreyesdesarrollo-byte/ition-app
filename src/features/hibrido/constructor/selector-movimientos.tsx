import * as React from 'react'
import { Check, Plus, Search } from 'lucide-react'
import { Boton } from '@/core/ui/boton'
import { Dialogo } from '@/core/ui/dialogo'
import type { MovimientoBiblioteca, TipoMovimiento } from '@/domain/hibrido/modelos'
import { ETIQUETA_TIPO_MOVIMIENTO, filtrarMovimientos } from '@/domain/hibrido/movimientos'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { cn } from '@/lib/cn'
import { FotoMovimiento } from '../ficha-movimiento'
import { fotoDeMovimiento } from '../fotos'
import { IconoMovimiento } from '../iconos'
import { Selector } from './campos'

const TIPOS: (TipoMovimiento | 'todos')[] = ['todos', 'carrera', 'ergometro', 'estacion', 'fuerza', 'movilidad']

/** Miniatura 16:9 de cualquier movimiento (foto híbrida, foto de las rutinas o ícono). */
export function MiniaturaMovimiento({ m, className }: { m: MovimientoBiblioteca; className?: string }) {
  if (m.origen === 'general') return <MiniaturaEjercicio claveFoto={m.claveFoto} nombre={m.nombre} className={cn('aspect-video rounded-[8px]', className)} />
  if (fotoDeMovimiento(m.id)) return <FotoMovimiento movimientoId={m.id} nombre={m.nombre} conAviso={false} className={className} />
  return (
    <span role="img" aria-label={m.nombre} className={cn('flex aspect-video items-center justify-center rounded-[8px] bg-tarjeta', className)}>
      <IconoMovimiento id={m.id} tipo={m.tipo} className="size-5 text-tinta-suave" />
    </span>
  )
}

/**
 * Elegir movimientos para un bloque: búsqueda por nombre, tipo y
 * equipamiento, en la biblioteca híbrida y en la general. Se pueden sumar
 * varios seguidos.
 */
export function SelectorMovimientos({
  movimientos,
  alAgregar,
  alCerrar,
  destino,
}: {
  movimientos: readonly MovimientoBiblioteca[]
  alAgregar: (m: MovimientoBiblioteca) => void
  alCerrar: () => void
  destino: string
}) {
  const [texto, setTexto] = React.useState('')
  const [tipo, setTipo] = React.useState<TipoMovimiento | 'todos'>('todos')
  const [equipo, setEquipo] = React.useState('todos')
  const [agregados, setAgregados] = React.useState<string[]>([])
  const equipos = React.useMemo(() => ['todos', ...[...new Set(movimientos.flatMap((m) => m.equipamiento))].sort((a, b) => a.localeCompare(b, 'es'))], [movimientos])
  const lista = filtrarMovimientos(movimientos, { texto, tipo: tipo === 'todos' ? null : tipo, equipamiento: equipo === 'todos' ? null : equipo })
  const grupos = [
    { titulo: 'Biblioteca híbrida', items: lista.filter((m) => m.origen === 'hibrido') },
    { titulo: 'Ejercicios generales', items: lista.filter((m) => m.origen === 'general') },
  ].filter((g) => g.items.length > 0)

  return (
    <Dialogo
      idTitulo="titulo-selector-movimientos"
      titulo={`Agregar movimientos a «${destino}»`}
      alCerrar={alCerrar}
      ancho="amplio"
      pie={
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-tinta-suave">{agregados.length ? `${agregados.length} agregados` : 'Tocá un movimiento para sumarlo.'}</p>
          <Boton tamano="chico" onClick={alCerrar}>
            Listo
          </Boton>
        </div>
      }
    >
      <div className="sticky top-0 z-10 -mx-5 -mt-3 space-y-2 bg-superficie px-5 pt-3 pb-3">
        <label className="flex h-10 items-center gap-2 rounded-[10px] border border-linea-fuerte px-3 focus-within:border-tinta">
          <Search aria-hidden className="size-4 text-tinta-suave" strokeWidth={1.8} />
          <span className="sr-only">Buscar por nombre</span>
          <input
            type="search"
            value={texto}
            onChange={(ev) => setTexto(ev.currentTarget.value)}
            placeholder="Buscar por nombre"
            className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Tipo" className="flex flex-wrap gap-1">
            {TIPOS.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                onClick={() => setTipo(t)}
                className={cn('h-8 rounded-full px-3 text-[13px]', tipo === t ? 'bg-tinta text-tinta-invertida' : 'bg-tarjeta')}
              >
                {t === 'todos' ? 'Todos' : ETIQUETA_TIPO_MOVIMIENTO[t]}
              </button>
            ))}
          </div>
          <Selector
            etiqueta="Equipamiento"
            oculta
            valor={equipo}
            opciones={equipos.map((e) => ({ valor: e, texto: e === 'todos' ? 'Todo el equipamiento' : e }))}
            alCambiar={setEquipo}
            className="ml-auto w-[210px]"
          />
        </div>
      </div>

      {grupos.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-tinta-tenue">No hay movimientos con esos filtros.</p>
      ) : (
        grupos.map((g) => (
          <section key={g.titulo} className="mt-2">
            <h3 className="text-[12.5px] font-semibold tracking-wide text-tinta-suave uppercase">{g.titulo}</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {g.items.map((m) => {
                const veces = agregados.filter((x) => x === m.id).length
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        alAgregar(m)
                        setAgregados((a) => [...a, m.id])
                      }}
                      className="flex w-full items-center gap-3 rounded-[12px] border border-linea p-2 text-left transition-colors hover:border-linea-fuerte"
                    >
                      <MiniaturaMovimiento m={m} className="w-[76px] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold">{m.nombre}</span>
                        <span className="block truncate text-[12.5px] text-tinta-suave">
                          {ETIQUETA_TIPO_MOVIMIENTO[m.tipo]} · {m.equipamiento.join(', ')}
                        </span>
                      </span>
                      <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full', veces ? 'bg-activo text-activo-texto' : 'bg-tarjeta')}>
                        {veces ? <Check aria-hidden className="size-4" strokeWidth={2.5} /> : <Plus aria-hidden className="size-4" strokeWidth={2} />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </Dialogo>
  )
}
