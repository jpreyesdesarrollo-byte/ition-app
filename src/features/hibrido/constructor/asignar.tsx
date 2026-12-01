import * as React from 'react'
import { Boton } from '@/core/ui/boton'
import { Dialogo } from '@/core/ui/dialogo'
import type { AsignacionHibrida } from '@/domain/hibrido/modelos'
import type { Cliente, Id } from '@/domain/modelos'
import { aFechaISO, esFechaISO, fechaDiaMes, type FechaISO } from '@/lib/fechas'
import { nuevoId } from '@/lib/ids'

/** Asignar la sesión a uno o más alumnos en una fecha. */
export function DialogoAsignar({
  clientes,
  planId,
  entrenadorId,
  existentes,
  alAsignar,
  alCerrar,
}: {
  clientes: Cliente[]
  planId: Id
  entrenadorId: Id
  existentes: AsignacionHibrida[]
  alAsignar: (a: AsignacionHibrida[]) => Promise<void>
  alCerrar: () => void
}) {
  const [elegidos, setElegidos] = React.useState<Id[]>([])
  const [fecha, setFecha] = React.useState<FechaISO>(aFechaISO(new Date()))
  const [guardando, setGuardando] = React.useState(false)
  const fechaValida = esFechaISO(fecha)
  const repetidos = elegidos.filter((c) => existentes.some((a) => a.clienteId === c && a.fecha === fecha && a.estado === 'programada'))

  const asignar = async () => {
    setGuardando(true)
    const ahora = new Date().toISOString()
    await alAsignar(
      elegidos
        .filter((c) => !repetidos.includes(c))
        .map((clienteId) => ({ id: nuevoId(), planId, clienteId, entrenadorId, fecha, estado: 'programada', creadaEn: ahora })),
    )
  }

  return (
    <Dialogo
      idTitulo="titulo-asignar"
      titulo="Asignar la sesión"
      alCerrar={alCerrar}
      pie={
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-tinta-suave">
            {elegidos.length === 0 ? 'Elegí al menos un alumno.' : fechaValida ? `Para el ${fechaDiaMes(fecha)}` : 'Elegí una fecha.'}
          </p>
          <Boton tamano="chico" disabled={!fechaValida || elegidos.length === 0 || repetidos.length === elegidos.length || guardando} onClick={() => void asignar()}>
            Asignar{elegidos.length > 1 ? ` a ${elegidos.length} alumnos` : ''}
          </Boton>
        </div>
      }
    >
      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-tinta-suave">Fecha</span>
        <input
          type="date"
          value={fecha}
          onChange={(ev) => setFecha(ev.currentTarget.value)}
          className="h-10 w-full rounded-[10px] border border-linea-fuerte px-3 text-[14.5px] outline-none focus:border-tinta"
        />
      </label>
      <fieldset className="mt-4">
        <legend className="mb-1 text-[12.5px] font-medium text-tinta-suave">Alumnos</legend>
        {clientes.length === 0 ? (
          <p className="text-[14px] text-tinta-suave">Todavía no tenés alumnos.</p>
        ) : (
          <ul className="divide-y divide-linea border-y border-linea">
            {clientes.map((c) => {
              const ya = existentes.some((a) => a.clienteId === c.id && a.fecha === fecha && a.estado === 'programada')
              return (
                <li key={c.id}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
                    <input
                      type="checkbox"
                      checked={elegidos.includes(c.id)}
                      onChange={(ev) => {
                        const marcado = ev.currentTarget.checked
                        setElegidos((x) => (marcado ? [...x, c.id] : x.filter((y) => y !== c.id)))
                      }}
                      className="size-4 accent-[var(--tinta)]"
                    />
                    <span className="flex-1 text-[15px]">{c.nombre}</span>
                    {ya && <span className="text-[12.5px] text-tinta-suave">Ya la tiene ese día</span>}
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </fieldset>
      <p className="mt-3 text-[12.5px] leading-snug text-tinta-tenue">
        El alumno la ve en su app ese día. Si después editás la sesión, los cambios le llegan mientras no la haya empezado.
      </p>
    </Dialogo>
  )
}
