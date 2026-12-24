import { Check, Minus, Plus } from 'lucide-react'
import type { ValorVezPasada } from '@/domain/resumen-progreso'
import { LIMITES, type EjercicioSesion, type SerieSesion } from '@/domain/sesion-activa'
import { cn } from '@/lib/cn'
import { BotonPaso, CampoNumero, type EstadoFila } from './fila-serie'

const ETIQUETA: Record<EstadoFila, string> = { pendiente: 'Pendiente', en_curso: 'En curso', completada: 'Completada' }
const AHORA: Record<EstadoFila, string> = { pendiente: 'para hacer', en_curso: 'ahora', completada: 'hecha' }

const num = (v: number) => String(v).replace('.', ',')

/** «42,5 kg × 10», «12 rep», «30 s por lado». */
export function textoSerie(e: Pick<EjercicioSesion, 'medida' | 'conPeso' | 'unidadCarga' | 'porLado'>, v: { carga: number | null; cantidad: number }) {
  const cantidad = e.medida === 'tiempo' ? `${v.cantidad} s` : `${v.cantidad}`
  if (e.conPeso && v.carga !== null) return `${num(v.carga)} ${e.unidadCarga} × ${cantidad}`
  return e.medida === 'tiempo' ? cantidad : `${cantidad} rep`
}

interface Comunes {
  ejercicio: EjercicioSesion
  serie: SerieSesion
  estado: EstadoFila
  bloqueada: boolean
  alConfirmar: () => void
  alDesmarcar: () => void
  /** Sobre la foto (lienzo E1): las cerradas en filas de vidrio con texto blanco. */
  vidrio?: boolean
}

/** Botón redondo de la derecha: confirmar (círculo) o volver a dejarla pendiente (tilde). */
function Marca({ serie: s, estado, bloqueada, alConfirmar, alDesmarcar, vidrio = false }: Omit<Comunes, 'ejercicio'>) {
  return estado === 'completada' ? (
    <button
      type="button"
      onClick={alDesmarcar}
      disabled={bloqueada}
      aria-label={`Serie ${s.numero} completada. Volver a dejarla pendiente`}
      className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-marca-elegido text-white">
        <Check aria-hidden className="size-4" strokeWidth={2.75} />
      </span>
    </button>
  ) : (
    <button
      type="button"
      onClick={alConfirmar}
      disabled={bloqueada}
      aria-label={`Confirmar serie ${s.numero}`}
      className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
    >
      <span aria-hidden className={cn('size-9 rounded-full border-[1.5px]', estado === 'en_curso' ? 'border-marca' : vidrio ? 'border-white/55' : 'border-linea-fuerte')} />
    </button>
  )
}

/** Una serie cerrada: una línea; tocarla la abre. */
export function SerieCerrada(p: Comunes & { alAbrir: () => void }) {
  const { ejercicio: e, serie: s, estado } = p
  return (
    <li
      aria-label={`Serie ${s.numero}, ${ETIQUETA[estado].toLowerCase()}`}
      data-estado={estado}
      className={cn(
        'flex min-h-[56px] items-center gap-2',
        p.vidrio
          ? cn('my-2 rounded-[16px] border px-3 text-white backdrop-blur-md', estado === 'completada' ? 'border-white/25 bg-white/25' : 'border-white/40 bg-white/12')
          : cn('px-1', estado === 'completada' ? 'my-1 rounded-[14px] bg-fondo px-3' : 'border-b border-linea'),
      )}
    >
      <button type="button" onClick={p.alAbrir} aria-label={`Abrir serie ${s.numero}`} className="flex min-h-11 flex-1 items-center gap-3 text-left">
        <span className={cn('w-[60px] shrink-0 text-[13px]', p.vidrio ? 'text-white/80' : 'text-tinta-suave')}>Serie {s.numero}</span>
        <span className="flex-1 text-[16px] font-medium tabular-nums">{textoSerie(e, s)}</span>
        <span className="sr-only">{ETIQUETA[estado]}</span>
      </button>
      <Marca {...p} />
    </li>
  )
}

/** La serie abierta (la de ahora, o la que se tocó para corregir), con controles grandes. */
export function SerieAbierta(p: Comunes & { vezPasada: ValorVezPasada | undefined; alCambiar: (campo: 'cantidad' | 'carga', valor: number | null) => void }) {
  const { ejercicio: e, serie: s, estado, bloqueada, alCambiar } = p
  const porTiempo = e.medida === 'tiempo'
  const paso = porTiempo ? 5 : 1
  const pasoCarga = e.unidadCarga === 'lb' ? 5 : 2.5
  const carga = s.carga ?? 0
  return (
    <li
      aria-label={`Serie ${s.numero}, ${ETIQUETA[estado].toLowerCase()}`}
      data-estado={estado}
      data-abierta
      data-latido={p.vidrio && estado === 'en_curso' ? '' : undefined}
      className={cn(
        'my-2 rounded-[18px] p-3.5',
        p.vidrio ? cn('bg-tarjeta text-tinta', estado === 'en_curso' && 'animate-latido') : 'border-[1.5px] border-marca-elegido bg-[#E4F0F2]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-marca">
          {p.vidrio && estado === 'en_curso' && <i aria-hidden className="size-2 animate-punto rounded-full bg-[#3FC6D6]" />}
          Serie {s.numero} · {AHORA[estado]}
          <span className="sr-only"> ({ETIQUETA[estado]})</span>
        </p>
        <div className="flex items-center gap-1">
          {p.vezPasada && <p className="text-[13px] text-tinta-suave tabular-nums">La vez pasada: {textoSerie(e, p.vezPasada)}</p>}
          <Marca {...p} vidrio={false} />
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        {e.conPeso ? (
          <Control unidad={e.unidadCarga === 'lb' ? 'libras' : 'kilos'}>
            <BotonPaso etiqueta={`Restar ${num(pasoCarga)} ${e.unidadCarga} a la serie ${s.numero}`} disabled={bloqueada || carga <= 0} onClick={() => alCambiar('carga', Math.max(0, carga - pasoCarga))}>
              <Minus aria-hidden className="size-4" strokeWidth={2} />
            </BotonPaso>
            <CampoNumero
              etiqueta={`Carga de la serie ${s.numero} en ${e.unidadCarga}`}
              valor={s.carga}
              decimales
              max={LIMITES.cargaMax}
              sufijo={null}
              disabled={bloqueada}
              alCambiar={(v) => alCambiar('carga', v)}
              className="w-[64px] text-center font-display text-[26px]"
            />
            <BotonPaso etiqueta={`Sumar ${num(pasoCarga)} ${e.unidadCarga} a la serie ${s.numero}`} disabled={bloqueada || carga >= LIMITES.cargaMax} onClick={() => alCambiar('carga', Math.min(LIMITES.cargaMax, carga + pasoCarga))}>
              <Plus aria-hidden className="size-4" strokeWidth={2} />
            </BotonPaso>
          </Control>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[16px] border border-linea bg-tarjeta text-[14px] text-tinta-suave">Sin peso</div>
        )}
        <Control unidad={porTiempo ? 'segundos' : e.porLado ? 'reps por lado' : 'reps'}>
          <BotonPaso
            etiqueta={`Restar ${porTiempo ? '5 segundos' : 'una repetición'} a la serie ${s.numero}`}
            disabled={bloqueada || s.cantidad <= 0}
            onClick={() => alCambiar('cantidad', Math.max(0, s.cantidad - paso))}
          >
            <Minus aria-hidden className="size-4" strokeWidth={2} />
          </BotonPaso>
          <CampoNumero
            etiqueta={`${porTiempo ? 'Segundos' : 'Repeticiones'} de la serie ${s.numero}${e.porLado ? ', por lado' : ''}`}
            valor={s.cantidad}
            decimales={false}
            max={LIMITES.cantidadMax}
            sufijo={null}
            disabled={bloqueada}
            alCambiar={(v) => alCambiar('cantidad', v ?? 0)}
            className="w-[48px] text-center font-display text-[26px]"
          />
          <BotonPaso
            etiqueta={`Sumar ${porTiempo ? '5 segundos' : 'una repetición'} a la serie ${s.numero}`}
            disabled={bloqueada || s.cantidad >= LIMITES.cantidadMax}
            onClick={() => alCambiar('cantidad', s.cantidad + paso)}
          >
            <Plus aria-hidden className="size-4" strokeWidth={2} />
          </BotonPaso>
        </Control>
      </div>
    </li>
  )
}

function Control({ unidad, children }: { unidad: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center rounded-[16px] border border-linea bg-tarjeta py-1.5">
      <div className="flex items-center">{children}</div>
      <span className="-mt-1 text-[11px] text-tinta-suave">{unidad}</span>
    </div>
  )
}
