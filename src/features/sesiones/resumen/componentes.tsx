import * as React from 'react'
import { Check, ChevronDown, ChevronRight, Clock, Dumbbell, Layers, Repeat, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import type { RecordPersonal, ResumenEjercicio, ResumenSesion } from '@/domain/resumen'
import { SENSACIONES, type Sensacion } from '@/domain/sesion-activa'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { textoDuracion, textoNumero, textoRango, textoValor, textoVolumen } from '@/features/progreso/formato'
import { cn } from '@/lib/cn'

/** Pasos de la animación de entrada: el contenido aparece después del check. */
const retardo = (ms: number): React.CSSProperties => ({
  animationDelay: `${ms}ms`,
})

// ── Encabezado ─────────────────────────────────────────────────────────────

export function EncabezadoLogro({ completa, rutina, series }: { completa: boolean; rutina: string; series: ResumenSesion['series'] }) {
  return (
    <header className="flex flex-col items-center pt-[max(env(safe-area-inset-top),1.25rem)] text-center">
      <div className="relative flex size-[118px] items-center justify-center">
        <span aria-hidden className="animate-logro-halo absolute inset-0 rounded-full bg-activo-suave" />
        <span aria-hidden className="animate-logro-circulo relative flex size-[74px] items-center justify-center rounded-full bg-activo">
          <svg
            viewBox="0 0 24 24"
            className="size-9 text-activo-texto"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} className="animate-logro-check" />
          </svg>
        </span>
      </div>
      <h1 className="animate-aparecer mt-3 text-[26px] leading-tight font-bold tracking-[-0.02em]" style={retardo(620)}>
        {completa ? '¡Entrenamiento completado!' : 'Entrenamiento guardado'}
      </h1>
      <p className="animate-aparecer mt-1 max-w-[320px] text-[15.5px] leading-snug text-tinta-suave" style={retardo(700)}>
        {completa
          ? `Terminaste tu sesión de ${rutina}`
          : `Registraste ${series.hechas} de ${series.total} series de tu sesión de ${rutina}`}
      </p>
    </header>
  )
}

// ── Métricas ───────────────────────────────────────────────────────────────

function Metrica({ icono: Icono, etiqueta, valor }: { icono: typeof Clock; etiqueta: string; valor: string }) {
  const tamano = valor.length <= 5 ? 'text-[25px]' : valor.length <= 8 ? 'text-[21px]' : 'text-[18px]'
  return (
    <div className="flex min-w-0 flex-col rounded-[18px] bg-tarjeta px-3 pt-3 pb-3">
      <Icono aria-hidden className="size-[22px] text-activo" strokeWidth={2} />
      <p className="mt-2 text-[13px] text-tinta-suave">{etiqueta}</p>
      <p className={cn('mt-0.5 truncate leading-tight font-bold tracking-[-0.02em] tabular-nums', tamano)}>{valor}</p>
    </div>
  )
}

/**
 * Duración, series y volumen. Si la sesión no tiene volumen calculable (sin
 * series con carga), en su lugar van las repeticiones; si tampoco hay, los
 * ejercicios hechos.
 */
export function MetricasSesion({ r }: { r: ResumenSesion }) {
  const hechos = r.ejercicios.filter((e) => e.estado !== 'omitido').length
  const tercera =
    r.volumen !== null
      ? {
          icono: Dumbbell,
          etiqueta: 'Volumen total',
          valor: textoVolumen(r.volumen),
        }
      : r.repeticiones > 0
        ? {
            icono: Repeat,
            etiqueta: 'Repeticiones',
            valor: textoNumero(r.repeticiones, 0),
          }
        : {
            icono: Dumbbell,
            etiqueta: 'Ejercicios',
            valor: `${hechos} de ${r.ejercicios.length}`,
          }
  return (
    <div className="animate-aparecer grid grid-cols-3 gap-2" style={retardo(780)}>
      <Metrica icono={Clock} etiqueta="Duración" valor={r.duracionMs === null ? '—' : textoDuracion(r.duracionMs)} />
      <Metrica icono={Layers} etiqueta="Series" valor={textoNumero(r.series.hechas, 0)} />
      <Metrica {...tercera} />
    </div>
  )
}

// ── Récord ─────────────────────────────────────────────────────────────────

export function TarjetaRecord({ records, enlace }: { records: RecordPersonal[]; enlace: string }) {
  const r = records[0]
  if (!r) return null
  return (
    <Link
      to={enlace}
      className="animate-aparecer flex items-center gap-3.5 rounded-[18px] bg-activo-suave py-3.5 pr-3 pl-4"
      style={retardo(860)}
    >
      <Trophy aria-hidden className="size-8 shrink-0 text-activo" strokeWidth={1.8} />
      <span aria-hidden className="h-9 w-px shrink-0 bg-activo-borde" />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-tight font-bold text-activo">
          {records.length > 1 ? `${records.length} récords personales` : 'Nuevo récord personal'}
        </span>
        <span className="mt-0.5 block truncate text-[14.5px] text-tinta-suave">
          {r.nombre} · {textoValor(r.valor, r.unidad)}
          {records.length > 1 && ` y ${records.length - 1} más`}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-activo" strokeWidth={2.25} />
    </Link>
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
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-activo text-activo-texto">
        <Check aria-hidden className="size-4" strokeWidth={3} />
        <span className="sr-only">Completo</span>
      </span>
    )
  }
  return (
    <span className="shrink-0 rounded-full bg-tarjeta-fuerte px-2.5 py-1 text-[12px] font-medium text-tinta-suave tabular-nums">
      {e.estado === 'omitido' ? 'Omitido' : `${e.seriesHechas} de ${e.ejercicio.series.length}`}
    </span>
  )
}

function FilaEjercicio({ e }: { e: ResumenEjercicio }) {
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
        <MiniaturaEjercicio claveFoto={ej.claveFoto} nombre={ej.nombre} className="h-[54px] w-[84px] shrink-0 rounded-[10px]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold">{ej.nombre}</span>
          <span className="mt-0.5 block text-[13.5px] leading-snug text-tinta-suave tabular-nums">{detalleEjercicio(e)}</span>
        </span>
        <Estado e={e} />
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 text-tinta-tenue transition-transform', abierta && 'rotate-180')}
          strokeWidth={2}
        />
      </button>
      {abierta && (
        <ol id={id} aria-label={`Series de ${ej.nombre}`} className="mb-2.5 ml-[96px] space-y-1 text-[13.5px]">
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

export function EjerciciosRealizados({ ejercicios }: { ejercicios: ResumenEjercicio[] }) {
  return (
    <section aria-labelledby="titulo-realizados" className="animate-aparecer" style={retardo(940)}>
      <h2 id="titulo-realizados" className="text-[20px] font-bold tracking-[-0.01em]">
        Ejercicios realizados
      </h2>
      <ul className="mt-1 divide-y divide-linea">
        {ejercicios.map((e) => (
          <FilaEjercicio key={e.ejercicio.ejercicioAsignadoId} e={e} />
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

/** Caras simples y del mismo trazo; solo cambian la boca y, en la última, los ojos. */
function Cara({ nivel }: { nivel: Sensacion }) {
  const boca: Record<Sensacion, string> = {
    muy_facil: 'M7.5 13.5 Q12 19 16.5 13.5',
    facil: 'M8.5 14.5 Q12 17.5 15.5 14.5',
    moderado: 'M8.5 15 Q12 16.6 15.5 15',
    exigente: 'M8.5 16.5 Q12 13.5 15.5 16.5',
    muy_exigente: 'M8 16.4 l2 -1.2 2 1.2 2 -1.2 2 1.2',
  }
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className="size-8"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      {nivel === 'muy_exigente' ? (
        <path d="M7.6 8.6 l2 1.2 -2 1.2 M16.4 8.6 l-2 1.2 2 1.2" />
      ) : (
        <>
          <circle cx="9" cy="10" r="0.6" fill="currentColor" />
          <circle cx="15" cy="10" r="0.6" fill="currentColor" />
        </>
      )}
      <path d={boca[nivel]} />
    </svg>
  )
}

export function ComoTeSentiste({ valor, alElegir }: { valor: Sensacion | null; alElegir: (v: Sensacion | null) => void }) {
  return (
    <section
      aria-labelledby="titulo-sensacion"
      className="animate-aparecer rounded-[20px] border border-linea px-3 pt-4 pb-3"
      style={retardo(1000)}
    >
      <h2 id="titulo-sensacion" className="px-1 text-[18px] font-bold tracking-[-0.01em]">
        ¿Cómo te sentiste?
      </h2>
      <div role="radiogroup" aria-labelledby="titulo-sensacion" className="mt-2.5 grid grid-cols-5 gap-0.5">
        {SENSACIONES.map((s) => {
          const elegida = valor === s
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={elegida}
              // Tocar la elegida la desmarca.
              onClick={() => alElegir(elegida ? null : s)}
              className="flex flex-col items-center gap-1 rounded-[14px] py-1"
            >
              <span
                className={cn(
                  'flex size-[50px] items-center justify-center rounded-full transition-colors duration-200',
                  elegida ? 'bg-activo-suave text-activo' : 'text-tinta-suave',
                )}
              >
                <Cara nivel={s} />
              </span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-center text-[12.5px] leading-tight transition-colors duration-200',
                  elegida ? 'bg-activo-suave font-semibold text-activo' : 'text-tinta-suave',
                )}
              >
                {ETIQUETA_SENSACION[s]}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
