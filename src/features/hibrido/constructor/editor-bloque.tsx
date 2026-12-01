import * as React from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, CopyPlus, Plus, SlidersHorizontal, Star, Trash } from 'lucide-react'
import type { Bloque, Lado, MovimientoBiblioteca, ObjetivoPaso, PasoBloque, TipoBloque } from '@/domain/hibrido/modelos'
import { movimientoPorId } from '@/domain/hibrido/movimientos'
import { duracionBloque, ETIQUETA_TIPO_BLOQUE, type Problema } from '@/domain/hibrido/plan'
import { cn } from '@/lib/cn'
import { duracionCorta } from '../formato'
import { IconoBloque } from '../iconos'
import { BotonIcono, Casilla, CampoNumeroCompacto, CampoTexto, Selector } from './campos'
import { MiniaturaMovimiento } from './selector-movimientos'

export const TIPOS_BLOQUE: TipoBloque[] = ['warmup', 'circuit', 'strength', 'intervals', 'for_time', 'amrap', 'endurance', 'cooldown']

export type CambiosPaso = Partial<Omit<PasoBloque, 'id' | 'objetivo'>> & { objetivo?: Partial<ObjetivoPaso> }

type CampoObjetivo = 'series' | 'metros' | 'repeticiones' | 'segundos' | 'cargaKg' | 'ritmo' | 'descanso'

/** Los campos que tiene sentido mostrar para ese paso; el resto aparece con «Más campos». */
function camposDe(tipo: TipoBloque, m: MovimientoBiblioteca | undefined, p: PasoBloque, todos: boolean): Set<CampoObjetivo> {
  const o = p.objetivo
  const r = new Set<CampoObjetivo>()
  const conValor = (k: keyof ObjetivoPaso) => o[k] != null && o[k] !== ''
  const unidad = m?.unidad ?? 'repeticiones'
  const deRitmo = m?.tipo === 'carrera' || m?.tipo === 'ergometro'
  if (tipo === 'strength') {
    r.add('series')
    r.add(unidad === 'segundos' ? 'segundos' : 'repeticiones')
    r.add('descanso')
  } else if (tipo === 'intervals') {
    if (deRitmo) r.add('ritmo')
  } else {
    r.add(unidad === 'metros' ? 'metros' : unidad === 'repeticiones' ? 'repeticiones' : 'segundos')
    if (deRitmo) r.add('ritmo')
  }
  if (m?.conCarga) r.add('cargaKg')
  for (const k of ['metros', 'repeticiones', 'segundos', 'cargaKg', 'ritmo', 'series'] as const) if (conValor(k)) r.add(k)
  if (p.descansoSegundos) r.add('descanso')
  if (todos) {
    ;(['metros', 'repeticiones', 'segundos', 'cargaKg', 'ritmo', 'descanso'] as const).forEach((k) => r.add(k))
    if (tipo === 'strength') r.add('series')
  }
  return r
}

interface Props {
  bloque: Bloque
  numero: number
  total: number
  movimientos: readonly MovimientoBiblioteca[]
  problemas: Problema[]
  enfocado: boolean
  alCambiar: (cambios: Partial<Omit<Bloque, 'id' | 'pasos'>>) => void
  alCambiarTipo: (tipo: TipoBloque) => void
  alMover: (delta: -1 | 1) => void
  alDuplicar: () => void
  alEliminar: () => void
  alAgregarMovimiento: () => void
  alCambiarPaso: (pasoId: string, cambios: CambiosPaso) => void
  alMoverPaso: (pasoId: string, delta: -1 | 1) => void
  alEliminarPaso: (pasoId: string) => void
  alEnfocar: () => void
}

/** Un bloque en el constructor: encabezado, campos según su tipo y sus movimientos en orden. */
export function EditorBloque(p: Props) {
  const { bloque: b } = p
  const [colapsado, setColapsado] = React.useState(false)
  const d = duracionBloque(b, p.movimientos)
  const problemasBloque = p.problemas.filter((x) => !x.pasoId)

  return (
    <section
      aria-label={`Bloque ${p.numero}: ${b.titulo || ETIQUETA_TIPO_BLOQUE[b.tipo]}`}
      onFocusCapture={p.alEnfocar}
      className={cn('rounded-[18px] border bg-superficie transition-colors', p.enfocado ? 'border-acento-borde ring-1 ring-acento-borde' : 'border-linea', p.problemas.length > 0 && !p.enfocado && 'border-peligro/40')}
    >
      <header className="flex items-center gap-2 px-4 pt-3.5 pb-3">
        <button
          type="button"
          onClick={() => setColapsado((c) => !c)}
          aria-expanded={!colapsado}
          aria-label={colapsado ? 'Mostrar el bloque' : 'Colapsar el bloque'}
          className="flex size-8 shrink-0 items-center justify-center rounded-[8px] text-tinta-suave hover:bg-tarjeta"
        >
          {colapsado ? <ChevronRight aria-hidden className="size-4" strokeWidth={2} /> : <ChevronDown aria-hidden className="size-4" strokeWidth={2} />}
        </button>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-tarjeta">
          <IconoBloque tipo={b.tipo} className="size-[18px]" />
        </span>
        <span className="shrink-0 text-[12.5px] font-medium text-tinta-suave tabular-nums">Bloque {p.numero}</span>
        <CampoTexto etiqueta={`Título del bloque ${p.numero}`} oculta valor={b.titulo} alCambiar={(titulo) => p.alCambiar({ titulo })} className="min-w-0 flex-1" />
        <Selector
          etiqueta={`Tipo del bloque ${p.numero}`}
          oculta
          valor={b.tipo}
          opciones={TIPOS_BLOQUE.map((t) => ({ valor: t, texto: ETIQUETA_TIPO_BLOQUE[t] }))}
          alCambiar={p.alCambiarTipo}
          className="w-[168px] shrink-0"
        />
        <div className="flex shrink-0 items-center">
          <BotonIcono etiqueta={b.destacado ? 'Quitar «Bloque clave»' : 'Marcar como «Bloque clave»'} onClick={() => p.alCambiar({ destacado: !b.destacado })}>
            <Star aria-hidden className={cn('size-4', b.destacado && 'fill-acento text-acento')} strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta="Subir el bloque" onClick={() => p.alMover(-1)} disabled={p.numero === 1}>
            <ArrowUp aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta="Bajar el bloque" onClick={() => p.alMover(1)} disabled={p.numero === p.total}>
            <ArrowDown aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta="Duplicar el bloque" onClick={p.alDuplicar}>
            <CopyPlus aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta="Eliminar el bloque" onClick={p.alEliminar} peligro>
            <Trash aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
        </div>
      </header>

      {colapsado ? (
        <p className="border-t border-linea px-4 py-2.5 text-[13px] text-tinta-suave">
          {ETIQUETA_TIPO_BLOQUE[b.tipo]} · {b.pasos.length} {b.pasos.length === 1 ? 'movimiento' : 'movimientos'}
          {d.segundos > 0 && ` · ${d.estimada ? '≈ ' : ''}${Math.round(d.segundos / 60)} min`}
        </p>
      ) : (
        <div className="border-t border-linea px-4 pt-3 pb-4">
          <CamposDelTipo b={b} alCambiar={p.alCambiar} />
          <CampoTexto
            etiqueta="Línea para el alumno (opcional)"
            valor={b.descripcion ?? ''}
            alCambiar={(descripcion) => p.alCambiar({ descripcion: descripcion || null })}
            placeholder="Por ejemplo: 8 min de trote suave + movilidad"
            className="mt-3"
          />

          <div className="mt-4">
            {b.pasos.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-linea-fuerte px-4 py-5 text-center text-[13.5px] text-tinta-suave">
                Este bloque todavía no tiene movimientos.
              </p>
            ) : (
              <ol className="space-y-2">
                {b.pasos.map((paso, i) => (
                  <FilaPaso
                    key={paso.id}
                    tipo={b.tipo}
                    paso={paso}
                    indice={i}
                    total={b.pasos.length}
                    movimiento={movimientoPorId(p.movimientos, paso.movimientoId)}
                    problemas={p.problemas.filter((x) => x.pasoId === paso.id)}
                    alCambiar={(c) => p.alCambiarPaso(paso.id, c)}
                    alMover={(delta) => p.alMoverPaso(paso.id, delta)}
                    alEliminar={() => p.alEliminarPaso(paso.id)}
                  />
                ))}
              </ol>
            )}
            <button
              type="button"
              onClick={p.alAgregarMovimiento}
              className="mt-2 flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[14px] font-medium text-tinta hover:bg-tarjeta"
            >
              <Plus aria-hidden className="size-4" strokeWidth={2} />
              Agregar movimiento
            </button>
          </div>

          {problemasBloque.length > 0 && (
            <ul className="mt-2 space-y-1 text-[13px] text-peligro">
              {problemasBloque.map((x) => (
                <li key={x.mensaje}>{x.mensaje}</li>
              ))}
            </ul>
          )}
          {d.segundos > 0 && (
            <p className="mt-2 text-[12.5px] text-tinta-tenue">
              Duración {d.estimada ? 'estimada' : 'indicada'}: {d.estimada ? '≈ ' : ''}
              {Math.round(d.segundos / 60)} min
            </p>
          )}
        </div>
      )}
    </section>
  )
}

/** Campos del bloque según su tipo: solo los que corresponden. */
function CamposDelTipo({ b, alCambiar }: { b: Bloque; alCambiar: Props['alCambiar'] }) {
  switch (b.tipo) {
    case 'circuit':
    case 'for_time':
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoNumeroCompacto etiqueta="Rondas" valor={b.rondas} min={1} max={99} alCambiar={(rondas) => alCambiar({ rondas })} invalido={!b.rondas} />
          <CampoNumeroCompacto
            etiqueta="Descanso entre rondas"
            unidad="s"
            valor={b.descansoEntreRondasSegundos}
            max={3600}
            alCambiar={(v) => alCambiar({ descansoEntreRondasSegundos: v })}
          />
          {b.tipo === 'for_time' && (
            <CampoNumeroCompacto etiqueta="Tiempo límite" unidad="min" valor={b.duracionMinutos} max={600} alCambiar={(v) => alCambiar({ duracionMinutos: v })} />
          )}
          <div className="col-span-2 flex items-end">
            <Casilla etiqueta="Descanso también después de la última ronda" valor={!!b.descansoTrasUltimaRonda} alCambiar={(v) => alCambiar({ descansoTrasUltimaRonda: v })} />
          </div>
        </div>
      )
    case 'intervals': {
      const iv = b.intervalo ?? { trabajoSegundos: 60, recuperacionSegundos: 60, repeticiones: 6, porDistanciaMetros: null }
      const cambiar = (c: Partial<typeof iv>) => alCambiar({ intervalo: { ...iv, ...c } })
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoNumeroCompacto etiqueta="Repeticiones" valor={iv.repeticiones} min={1} max={99} alCambiar={(v) => cambiar({ repeticiones: v ?? 0 })} invalido={!iv.repeticiones} />
          <CampoNumeroCompacto
            etiqueta="Esfuerzo"
            unidad="s"
            valor={iv.porDistanciaMetros ? null : iv.trabajoSegundos}
            max={3600}
            alCambiar={(v) => cambiar({ trabajoSegundos: v ?? 0 })}
          />
          <CampoNumeroCompacto etiqueta="o por distancia" unidad="m" valor={iv.porDistanciaMetros} max={10_000} alCambiar={(v) => cambiar({ porDistanciaMetros: v })} />
          <CampoNumeroCompacto etiqueta="Recuperación" unidad="s" valor={iv.recuperacionSegundos} max={3600} alCambiar={(v) => cambiar({ recuperacionSegundos: v ?? 0 })} />
        </div>
      )
    }
    case 'amrap':
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoNumeroCompacto etiqueta="Duración" unidad="min" valor={b.duracionMinutos} min={1} max={180} alCambiar={(v) => alCambiar({ duracionMinutos: v })} invalido={!b.duracionMinutos} />
        </div>
      )
    case 'warmup':
    case 'cooldown':
    case 'endurance':
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoNumeroCompacto etiqueta="Duración orientativa" unidad="min" valor={b.duracionMinutos} max={600} alCambiar={(v) => alCambiar({ duracionMinutos: v })} />
        </div>
      )
    default:
      return <p className="text-[13px] text-tinta-suave">Series, repeticiones, carga y descanso se indican en cada movimiento.</p>
  }
}

const LADOS: { valor: Lado | 'ninguno'; texto: string }[] = [
  { valor: 'ninguno', texto: 'Sin lado' },
  { valor: 'cada_lado', texto: 'Por lado' },
  { valor: 'izquierdo', texto: 'Izquierdo' },
  { valor: 'derecho', texto: 'Derecho' },
]

function FilaPaso({
  tipo,
  paso,
  indice,
  total,
  movimiento: m,
  problemas,
  alCambiar,
  alMover,
  alEliminar,
}: {
  tipo: TipoBloque
  paso: PasoBloque
  indice: number
  total: number
  movimiento: MovimientoBiblioteca | undefined
  problemas: Problema[]
  alCambiar: (c: CambiosPaso) => void
  alMover: (delta: -1 | 1) => void
  alEliminar: () => void
}) {
  const [todos, setTodos] = React.useState(false)
  const campos = camposDe(tipo, m, paso, todos)
  const o = paso.objetivo
  const obj = (c: Partial<ObjetivoPaso>) => alCambiar({ objetivo: c })
  const invalido = problemas.length > 0

  return (
    <li className={cn('rounded-[14px] border p-3', invalido ? 'border-peligro/50' : 'border-linea')}>
      <div className="flex items-center gap-3">
        {m ? <MiniaturaMovimiento m={m} className="w-[64px] shrink-0" /> : <span className="aspect-video w-[64px] shrink-0 rounded-[8px] bg-tarjeta" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">
            <span className="mr-1.5 text-tinta-tenue tabular-nums">{indice + 1}.</span>
            {paso.nombre}
          </p>
          {tipo === 'intervals' && <p className="text-[12.5px] text-tinta-suave">Tiempo o distancia: los del bloque</p>}
        </div>
        <div className="flex shrink-0 items-center">
          <BotonIcono etiqueta={todos ? 'Menos campos' : 'Más campos'} onClick={() => setTodos((t) => !t)}>
            <SlidersHorizontal aria-hidden className={cn('size-4', todos && 'text-tinta')} strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta={`Subir ${paso.nombre}`} onClick={() => alMover(-1)} disabled={indice === 0}>
            <ArrowUp aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta={`Bajar ${paso.nombre}`} onClick={() => alMover(1)} disabled={indice === total - 1}>
            <ArrowDown aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
          <BotonIcono etiqueta={`Quitar ${paso.nombre}`} onClick={alEliminar} peligro>
            <Trash aria-hidden className="size-4" strokeWidth={1.8} />
          </BotonIcono>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        {campos.has('series') && <CampoNumeroCompacto etiqueta="Series" valor={o.series} min={1} max={50} alCambiar={(series) => obj({ series })} invalido={invalido && !o.series} />}
        {campos.has('metros') && <CampoNumeroCompacto etiqueta="Distancia" unidad="m" valor={o.metros} max={100_000} alCambiar={(metros) => obj({ metros })} />}
        {campos.has('repeticiones') && <CampoNumeroCompacto etiqueta="Repeticiones" unidad="reps" valor={o.repeticiones} max={9999} alCambiar={(repeticiones) => obj({ repeticiones })} />}
        {campos.has('segundos') && <CampoNumeroCompacto etiqueta="Tiempo" unidad="s" valor={o.segundos} max={86_400} alCambiar={(segundos) => obj({ segundos })} />}
        {campos.has('cargaKg') && <CampoNumeroCompacto etiqueta="Carga" unidad="kg" decimales valor={o.cargaKg} max={1000} alCambiar={(cargaKg) => obj({ cargaKg })} />}
        {campos.has('ritmo') && <CampoTexto etiqueta="Ritmo" valor={o.ritmo ?? ''} max={40} placeholder={m?.tipo === 'ergometro' ? '2:00 /500 m' : '5:00 /km'} alCambiar={(ritmo) => obj({ ritmo: ritmo || null })} />}
        {campos.has('descanso') && (
          <CampoNumeroCompacto
            etiqueta={tipo === 'strength' ? 'Descanso entre series' : 'Descanso después'}
            unidad="s"
            valor={paso.descansoSegundos}
            max={3600}
            alCambiar={(descansoSegundos) => alCambiar({ descansoSegundos })}
          />
        )}
        {(tipo === 'strength' || todos) && (
          <Selector
            etiqueta="Lado"
            valor={paso.lado ?? 'ninguno'}
            opciones={LADOS}
            alCambiar={(v) => alCambiar({ lado: v === 'ninguno' ? null : v })}
          />
        )}
      </div>
      {todos && (
        <CampoTexto etiqueta="Notas para el alumno" valor={paso.notas ?? ''} max={300} alCambiar={(notas) => alCambiar({ notas: notas || null })} className="mt-2.5" />
      )}
      {m?.referenciaCompetencia && tipo !== 'strength' && (
        <p className="mt-2 text-[12px] text-tinta-tenue">
          Referencia de competencia: {m.referenciaCompetencia.valor} {m.referenciaCompetencia.unidad === 'm' ? 'm' : 'reps'}. En esta sesión podés usar {m.referenciaCompetencia.unidad === 'm' ? 'otra distancia' : 'otra cantidad'}.
        </p>
      )}
      {problemas.map((x) => (
        <p key={x.mensaje} className="mt-1.5 text-[13px] text-peligro">
          {x.mensaje}
        </p>
      ))}
      {paso.descansoSegundos && tipo !== 'strength' && !campos.has('descanso') ? <p className="mt-1 text-[12.5px]">Descanso: {duracionCorta(paso.descansoSegundos)}</p> : null}
    </li>
  )
}
