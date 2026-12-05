import { desdeFechaISO, fechaDiaMes, nombreDia, type FechaISO } from '@/lib/fechas'

/** «19/12». */
export function diaBarraMes(fecha: FechaISO): string {
  const [, m, d] = fecha.split('-')
  return `${d}/${m}`
}

/** Cuota vencida: una línea en rojo, con texto (no solo el color), que dice cómo pagarla. */
export function AvisoCuota({ vence }: { vence: FechaISO }) {
  return (
    <p role="status" className="border-y border-peligro/40 py-3 text-[15px] text-peligro">
      Tu cuota venció el {nombreDia(desdeFechaISO(vence), 'long')} {fechaDiaMes(vence)}. Pagala en recepción o por transferencia.
    </p>
  )
}
