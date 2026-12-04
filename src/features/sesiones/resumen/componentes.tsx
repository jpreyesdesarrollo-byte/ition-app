import * as React from 'react'
import { Check, ChevronDown, ChevronRight, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import type { ComparacionEjercicio, RecordPersonal, ResumenEjercicio, ResumenSesion } from '@/domain/resumen'
import { SENSACIONES, type Sensacion } from '@/domain/sesion-activa'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { textoDuracion, textoNumero, textoRango, textoValor, textoVolumen } from '@/features/progreso/formato'
import { cn } from '@/lib/cn'

/** Pasos de la animación de entrada: el contenido aparece después del check. */
const retardo = (ms: number): React.CSSProperties => ({
  animationDelay: `${ms}ms`,
})

// ── Bloque azul (lienzo S2) ────────────────────────────────────────────────

/** La tercera cifra: volumen; si no hay, repeticiones; si tampoco, ejercicios hechos. */
function terceraCifra(r: ResumenSesion): { valor: string; etiqueta: string } {
  if (r.volumen !== null) return { valor: textoVolumen(r.volumen), etiqueta: 'volumen' }
  if (r.repeticiones > 0) return { valor: textoNumero(r.repeticiones, 0), etiqueta: 'repeticiones' }
  const hechos = r.ejercicios.filter((e) => e.estado !== 'omitido').length
  return { valor: `${hechos} de ${r.ejercicios.length}`, etiqueta: 'ejercicios' }
}

/** «+2,5 kg», «+1 rep», «−5 s», o «igual». */
export function textoComparacion(c: ComparacionEjercicio): string {
  if (c.diferencia === 0) return 'igual'
  return `${c.diferencia > 0 ? '+' : '−'}${textoValor(Math.abs(c.diferencia), c.unidad)}`
}

/**
 * El bloque en el azul de la marca: el tilde, si se completó o se guardó, la
 * rutina como título, las cifras y «Mejor que la vez pasada» (los ejercicios
 * que superaron su última marca; si además es récord, abre Progreso).
 */
export function BloqueResumen({
  r,
  rutina,
  mejoras,
  enlaceRecord,
}: {
  r: ResumenSesion
  rutina: string
  mejoras: { nombre: string; clave: string; comparacion: ComparacionEjercicio; record: RecordPersonal | null }[]
  enlaceRecord: (clave: string) => string
}) {
  const tercera = terceraCifra(r)
  const cifras = [
    { etiqueta: 'duración', valor: r.duracionMs === null ? '—' : textoDuracion(r.duracionMs) },
    { etiqueta: 'series', valor: `${r.series.hechas} de ${r.series.total}` },
    tercera,
  ]
  return (
    <section aria-labelledby="titulo-resumen" className="-mx-4 rounded-b-[28px] bg-marca px-5 pt-[calc(env(safe-area-inset-top)+28px)] pb-7 text-white">
      <div className="flex items-center gap-3">
        <span aria-hidden className="animate-logro-circulo flex size-11 items-center justify-center rounded-full bg-white text-marca">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} className="animate-logro-check" />
          </svg>
        </span>
        <p className="text-[14px] text-white/85">{r.completa ? 'Entrenamiento completado' : 'Entrenamiento guardado'}</p>
      </div>
      <h1 id="titulo-resumen" className="animate-aparecer mt-5 font-display text-[42px] leading-[1.05] font-light break-words" style={retardo(300)}>
        {rutina}
      </h1>
      <p className="mt-1 text-[14.5px] text-white/80">
        {r.completa ? 'Terminaste todas las series' : `Registraste ${r.series.hechas} de ${r.series.total} series`}
      </p>
      <dl className="animate-aparecer mt-4 flex gap-6" style={retardo(450)}>
        {cifras.map((c) => (
          <div key={c.etiqueta} className="flex min-w-0 flex-col-reverse">
            <dt className="text-[12px] text-white/75">{c.etiqueta}</dt>
            <dd className="text-[17px] font-semibold whitespace-nowrap tabular-nums">{c.valor}</dd>
          </div>
        ))}
      </dl>

      {mejoras.length > 0 && (
        <section aria-labelledby="titulo-mejor" className="animate-aparecer mt-6" style={retardo(600)}>
          <h2 id="titulo-mejor" className="text-[12px] font-medium tracking-[0.1em] text-white/75 uppercase">
            Mejor que la vez pasada
          </h2>
          <ul className="mt-1.5">
            {mejoras.map((m) => {
              const contenido = (
                <>
                  <span className="min-w-0 flex-1 truncate">{m.nombre}</span>
                  {m.record && <Trophy aria-hidden className="size-4 shrink-0 text-[#9BE3C6]" strokeWidth={2} />}
                  <span className="shrink-0 text-[#9BE3C6] tabular-nums">{textoComparacion(m.comparacion)}</span>
                  {m.record && <ChevronRight aria-hidden className="size-4 shrink-0 text-white/70" />}
                </>
              )
              return (
                <li key={m.clave} className="border-t border-white/18">
                  {m.record ? (
                    <Link
                      to={enlaceRecord(m.record.clave)}
                      aria-label={`Nuevo récord personal: ${m.nombre}, ${textoValor(m.record.valor, m.record.unidad)} (${textoComparacion(m.comparacion)})`}
                      className="flex min-h-11 items-center gap-2 py-2 text-[15px]"
                    >
                      {contenido}
                    </Link>
                  ) : (
                    <div className="flex min-h-11 items-center gap-2 py-2 text-[15px]">{contenido}</div>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-[12px] text-white/65">Comparado con la última vez que hiciste cada ejercicio.</p>
        </section>
      )}
    </section>
  )
}

// ── Ejercicios ─────────────────────────────────────────────────────────────

function detalleEjercicio(e: ResumenEjercicio): string {
  const ej = e.ejercicio
  if (e.estado === 'omitido') return `Sin registrar · ${ej.series.length} ${ej.series.length === 1 ? 'serie' : 'series'} programadas`
  const partes = [`${e.seriesHechas} ${e.seriesHechas === 1 ? 'serie' : 'series'}`]
  if (e.cantidad) partes.push(`${textoRango(e.cantidad, 0)} ${ej.medida === 'tiempo' ? 's' : 'rep'}${ej.porLado ? ' por lado' : ''}`)
  if (e.carga) partes.push(`${textoRango(e.carga)} ${ej.unidadCarga}`)
  return partes.join(' · ')
}

function Estado({ e }: { e: ResumenEjercicio }) {
  if (e.estado === 'completo') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-white">
        <Check aria-hidden className="size-4" strokeWidth={3} />
        <span className="sr-only">Completo</span>
      </span>
    )
  }
  return (
    <span className="shrink-0 rounded-full border border-linea px-2.5 py-1 text-[12px] font-medium text-tinta-suave tabular-nums">
      {e.estado === 'omitido' ? 'Omitido' : `${e.seriesHechas} de ${e.ejercicio.series.length}`}
    </span>
  )
}

function FilaEjercicio({ e, comparacion }: { e: ResumenEjercicio; comparacion: ComparacionEjercicio | undefined }) {
  const [abierta, setAbierta] = React.useState(false)
  const ej = e.ejercicio
  const id = React.useId()
  return (
    <li>
      <button
        type="button"
        aria-expanded={abierta}
        aria-controls={id}
        onClick={() => setAbierta((a) => !a)}
        className="flex w-full items-center gap-3 py-2.5 text-left"
      >
        <MiniaturaEjercicio claveFoto={ej.claveFoto} nombre={ej.nombre} className="size-[52px] shrink-0 rounded-[12px]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-medium">{ej.nombre}</span>
          <span className="mt-0.5 block text-[13.5px] leading-snug text-tinta-suave tabular-nums">{detalleEjercicio(e)}</span>
          {comparacion && (
            <span
              className={cn(
                'mt-0.5 block text-[12.5px] tabular-nums',
                comparacion.diferencia > 0 ? 'text-marca-elegido' : comparacion.diferencia < 0 ? 'text-peligro' : 'text-tinta-suave',
              )}
            >
              Vez pasada: {textoComparacion(comparacion)}
            </span>
          )}
        </span>
        <Estado e={e} />
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 text-tinta-tenue transition-transform', abierta && 'rotate-180')}
          strokeWidth={2}
        />
      </button>
      {abierta && (
        <ol id={id} aria-label={`Series de ${ej.nombre}`} className="mb-2.5 ml-[64px] space-y-1 text-[13.5px]">
          {ej.series.map((s) => (
            <li key={s.id} className="flex justify-between gap-3 tabular-nums">
              <span className="text-tinta-suave">Serie {s.numero}</span>
              {s.estado === 'completada' ? (
                <span>
                  {s.cantidad} {ej.medida === 'tiempo' ? 's' : 'rep'}
                  {ej.conPeso && s.carga !== null ? ` · ${textoNumero(s.carga)} ${ej.unidadCarga}` : ''}
                </span>
              ) : (
                <span className="text-tinta-tenue">Sin registrar</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}

export function EjerciciosRealizados({
  ejercicios,
  comparaciones,
}: {
  ejercicios: ResumenEjercicio[]
  comparaciones: ReadonlyMap<string, ComparacionEjercicio>
}) {
  return (
    <section aria-labelledby="titulo-realizados" className="animate-aparecer" style={retardo(800)}>
      <h2 id="titulo-realizados" className="font-display text-[24px] leading-tight font-normal">
        Ejercicios
      </h2>
      <ul className="mt-2 divide-y divide-linea border-t border-linea">
        {ejercicios.map((e) => (
          <FilaEjercicio key={e.ejercicio.ejercicioAsignadoId} e={e} comparacion={comparaciones.get(e.ejercicio.ejercicioId)} />
        ))}
      </ul>
    </section>
  )
}

// ── Sensación ──────────────────────────────────────────────────────────────

export const ETIQUETA_SENSACION: Record<Sensacion, string> = {
  muy_facil: 'Muy fácil',
  facil: 'Fácil',
  moderado: 'Moderado',
  exigente: 'Exigente',
  muy_exigente: 'Muy exigente',
}

/** ¿Cómo te sentiste? Del 1 al 5 en una fila; lo elegido, subrayado en turquesa. Tocarlo otra vez lo saca. */
export function ComoTeSentiste({ valor, alElegir }: { valor: Sensacion | null; alElegir: (v: Sensacion | null) => void }) {
  return (
    <section aria-labelledby="titulo-sensacion" className="animate-aparecer" style={retardo(700)}>
      <h2 id="titulo-sensacion" className="font-display text-[24px] leading-tight font-normal">
        ¿Cómo te sentiste?
      </h2>
      <div role="radiogroup" aria-labelledby="titulo-sensacion" className="mt-3 grid grid-cols-5 overflow-hidden rounded-[16px] border border-linea bg-superficie">
        {SENSACIONES.map((s, i) => {
          const elegida = valor === s
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={elegida}
              aria-label={ETIQUETA_SENSACION[s]}
              onClick={() => alElegir(elegida ? null : s)}
              className={cn(
                'flex min-h-[68px] flex-col items-center justify-center gap-1 px-0.5 py-2 text-center transition-colors',
                i > 0 && 'border-l border-linea',
                elegida ? 'text-marca-elegido shadow-[inset_0_-2px_0_var(--color-marca-elegido)]' : 'text-tinta',
              )}
            >
              <span className="font-display text-[22px] leading-none font-light tabular-nums">{i + 1}</span>
              <span className={cn('text-[11.5px] leading-tight', elegida ? 'font-semibold' : 'text-tinta-suave')}>{ETIQUETA_SENSACION[s]}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
