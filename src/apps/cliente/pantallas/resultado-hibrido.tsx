import * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { aplicarEjecucion } from '@/domain/hibrido/ejecucion'
import { ResultadoEjecucion } from '@/features/hibrido/resultado'
import { useEjecucion, useGuardarHibrido } from '@/features/hibrido/usar-hibrido'
import { cn } from '@/lib/cn'
import { desdeFechaISO, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'

/** Resultado de una sesión por bloques: lo registrado, el esfuerzo percibido y las notas. */
export default function ResultadoHibrido() {
  const { ejecucionId = '' } = useParams()
  const ejecucion = useEjecucion(ejecucionId)
  const guardar = useGuardarHibrido()
  const navegar = useNavigate()
  const { avisar } = useAvisos()
  const [rpe, setRpe] = React.useState<number | null | undefined>(undefined)
  const [notas, setNotas] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const contenedor = (hijos: React.ReactNode) => (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">{hijos}</div>
    </div>
  )

  if (ejecucion.isError) return contenedor(<EstadoError alReintentar={() => void ejecucion.refetch()} />)
  if (ejecucion.isPending) return contenedor(<EstadoCarga etiqueta="Cargando el resultado" />)
  const e = ejecucion.data
  if (!e || e.estado !== 'completada') {
    return contenedor(
      <EstadoVacio
        titulo="No encontramos este resultado"
        texto="Puede que la sesión todavía esté en curso."
        accion={
          <Link to="/cliente/entrenamientos" className="text-[15px] underline underline-offset-4">
            Ver mis entrenamientos
          </Link>
        }
      />,
    )
  }

  const rpeActual = rpe === undefined ? e.rpe : rpe
  const notasActuales = notas === undefined ? (e.notas ?? '') : notas
  const cambio = rpeActual !== e.rpe || notasActuales.trim() !== (e.notas ?? '')
  const fecha = desdeFechaISO(e.fecha)

  const guardarCierre = async () => {
    await guardar.ejecucion(aplicarEjecucion(e, { tipo: 'sesion.cierre', rpe: rpeActual, notas: notasActuales }, new Date()))
    setRpe(undefined)
    setNotas(undefined)
    avisar('Guardado. Tu entrenador lo va a ver en tu seguimiento.')
  }

  return contenedor(
    <>
      <header className="flex items-start gap-2">
        <button type="button" onClick={() => navegar('/cliente/entrenamientos')} aria-label="Volver" className="-ml-1 flex size-10 shrink-0 items-center justify-center rounded-full">
          <ChevronLeft aria-hidden className="size-6" strokeWidth={2} />
        </button>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-hecho">Entrenamiento completado</p>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.025em]">{e.plan.titulo}</h1>
          <p className="mt-0.5 text-[14.5px] text-tinta-suave">
            {conMayuscula(nombreDia(fecha, 'long'))} {fechaDiaMes(e.fecha)}
          </p>
        </div>
      </header>

      <ResultadoEjecucion ejecucion={e} className="mt-5" />

      <section className="mt-6 border-t border-linea pt-5">
        <h2 id="titulo-rpe" className="text-[15px] font-semibold">
          Esfuerzo percibido <span className="font-normal text-tinta-suave">(opcional)</span>
        </h2>
        <p className="mt-0.5 text-[13px] text-tinta-suave">1 = muy fácil · 10 = máximo esfuerzo</p>
        <div role="radiogroup" aria-labelledby="titulo-rpe" className="mt-3 grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={rpeActual === v}
              onClick={() => setRpe(rpeActual === v ? null : v)}
              className={cn('h-11 rounded-[10px] text-[15px] font-semibold tabular-nums', rpeActual === v ? 'bg-tinta text-tinta-invertida' : 'bg-tarjeta')}
            >
              {v}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="text-[15px] font-semibold">Notas para tu entrenador</span>
          <textarea
            value={notasActuales}
            onChange={(ev) => setNotas(ev.currentTarget.value)}
            rows={3}
            maxLength={1000}
            placeholder="Cómo te sentiste, molestias, lo que quieras contarle."
            className="mt-2 w-full resize-none rounded-[14px] bg-tarjeta px-4 py-3 text-[15px] outline-none placeholder:text-tinta-tenue"
          />
        </label>
        <Boton ancho className="mt-3" disabled={!cambio} onClick={() => void guardarCierre()}>
          Guardar
        </Boton>
      </section>

      {e.revision && (
        <section className="mt-6 rounded-[16px] bg-tarjeta px-4 py-3.5">
          <h2 className="text-[13px] font-semibold text-tinta-suave">Devolución de tu entrenador</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{e.revision.nota}</p>
        </section>
      )}
    </>,
  )
}
