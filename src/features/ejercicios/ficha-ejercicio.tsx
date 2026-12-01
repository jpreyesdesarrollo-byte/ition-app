import { Boton } from '@/core/ui/boton'
import { Hoja } from '@/core/ui/hoja'
import type { EjercicioAsignado } from '@/domain/modelos'
import { textoCarga, textoDescanso, textoRepeticiones, textoSeries } from './formato'
import { DemostracionEjercicio } from '@/features/sesiones/entrenamiento/demostracion'

interface Props {
  ejercicio: EjercicioAsignado
  alCerrar: () => void
}

/**
 * Hoja con lo que el entrenador indicó para el ejercicio y su demostración:
 * la foto y, si el ejercicio tiene video, el video. Se abre desde cualquier
 * rutina, sea o no el día de entrenar, para ver los movimientos antes.
 */
export function FichaEjercicio({ ejercicio: e, alCerrar }: Props) {
  const carga = e.conPeso === false ? null : textoCarga(e)
  const datos: [string, string][] = [
    ['Series', textoSeries(e.series)],
    [e.medida === 'tiempo' ? 'Duración' : 'Repeticiones', textoRepeticiones(e)],
    ['Descanso', textoDescanso(e.descansoSegundos)],
    ...(carga ? ([['Carga sugerida', carga]] as [string, string][]) : []),
  ]

  return (
    <Hoja
      idTitulo="titulo-ficha"
      titulo={e.ejercicio.nombre}
      alCerrar={alCerrar}
    >
      <div className="mt-3">
        <DemostracionEjercicio key={e.id} claveFoto={e.ejercicio.claveFoto ?? null} nombre={e.ejercicio.nombre} />
      </div>
      <dl className="mt-4 divide-y divide-linea border-y border-linea">
        {datos.map(([t, v]) => (
          <div key={t} className="flex items-center justify-between py-2.5 text-[15px]">
            <dt className="text-tinta-suave">{t}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <Boton variante="secundario" ancho className="mt-4" onClick={alCerrar}>
        Cerrar
      </Boton>
    </Hoja>
  )
}
