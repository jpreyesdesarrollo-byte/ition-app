import * as React from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useAvisos } from '@/core/notifications/avisos'
import { Boton } from '@/core/ui/boton'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { aplicarEjecucion } from '@/domain/hibrido/ejecucion'
import { CampoArea } from '@/features/hibrido/constructor/campos'
import { ResultadoEjecucion } from '@/features/hibrido/resultado'
import { useClientesDelEntrenador, useEjecucion, useEntrenadorActual, useGuardarHibrido } from '@/features/hibrido/usar-hibrido'
import { desdeFechaISO, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { conMayuscula } from '@/lib/idioma'

/** Revisión de una sesión terminada por el alumno: resultados, su RPE y notas, y la devolución del entrenador. */
export default function RevisionEjecucion() {
  const { ejecucionId = '' } = useParams()
  const ejecucion = useEjecucion(ejecucionId)
  const entrenador = useEntrenadorActual()
  const clientes = useClientesDelEntrenador(entrenador.data)
  const guardar = useGuardarHibrido()
  const { avisar } = useAvisos()
  const [nota, setNota] = React.useState<string | null>(null)

  if (ejecucion.isError) return <EstadoError alReintentar={() => void ejecucion.refetch()} />
  if (ejecucion.isPending || clientes.isPending) return <EstadoCarga />
  const e = ejecucion.data
  const cliente = clientes.data?.find((c) => c.id === e?.clienteId)
  if (!e || !cliente || e.estado !== 'completada') return <EstadoVacio titulo="No encontramos esta sesión" texto="Puede que todavía esté en curso." />

  const texto = nota ?? e.revision?.nota ?? ''
  const enviar = async () => {
    await guardar.ejecucion(aplicarEjecucion(e, { tipo: 'sesion.revisar', nota: texto }, new Date()))
    setNota(null)
    avisar('Revisión guardada. El alumno la ve en su resultado.')
  }

  return (
    <div className="max-w-[920px]">
      <Link to={`/entrenador/alumnos/${cliente.id}`} className="inline-flex items-center gap-1.5 text-[14px] text-tinta-suave hover:text-tinta">
        <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
        {cliente.nombre}
      </Link>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-[-0.025em]">{e.plan.titulo}</h1>
      <p className="mt-1 text-[15px] text-tinta-suave">
        {conMayuscula(nombreDia(desdeFechaISO(e.fecha), 'long'))} {fechaDiaMes(e.fecha)} · {cliente.nombre}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ResultadoEjecucion ejecucion={e} />
        <aside className="h-fit space-y-4 rounded-[18px] border border-linea p-5">
          <div>
            <h2 className="text-[13px] font-semibold text-tinta-suave">Esfuerzo percibido</h2>
            <p className="text-[22px] font-bold tabular-nums">{e.rpe ? `${e.rpe} / 10` : 'Sin indicar'}</p>
          </div>
          <div>
            <h2 className="text-[13px] font-semibold text-tinta-suave">Notas del alumno</h2>
            <p className="mt-0.5 text-[14.5px] leading-relaxed">{e.notas ?? 'Sin notas.'}</p>
          </div>
          <div className="border-t border-linea pt-4">
            <CampoArea etiqueta="Tu devolución" valor={texto} placeholder="Qué salió bien y qué ajustar." alCambiar={setNota} />
            <Boton ancho tamano="chico" className="mt-3" disabled={!texto.trim() || texto === (e.revision?.nota ?? '')} onClick={() => void enviar()}>
              Guardar revisión
            </Boton>
          </div>
        </aside>
      </div>
    </div>
  )
}
