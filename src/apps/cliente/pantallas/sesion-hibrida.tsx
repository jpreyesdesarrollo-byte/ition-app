import * as React from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { Boton } from '@/core/ui/boton'
import { AvisoSinConexion, EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { Hoja } from '@/core/ui/hoja'
import { useEnLinea } from '@/core/ui/usar-en-linea'
import type { MovimientoBiblioteca } from '@/domain/hibrido/modelos'
import { movimientoPorId } from '@/domain/hibrido/movimientos'
import { sesionDisponible } from '@/domain/sesion-activa'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { FichaMovimiento, FotoMovimiento } from '@/features/hibrido/ficha-movimiento'
import { ResumenSesionHibrida } from '@/features/hibrido/resumen-sesion'
import { useBiblioteca, useSesionesHibridasDelCliente } from '@/features/hibrido/usar-hibrido'
import { MiniaturaEjercicio } from '@/features/ejercicios/miniatura-ejercicio'
import { conMayuscula } from '@/lib/idioma'
import { aFechaISO, desdeFechaISO, fechaDiaMes, nombreDia } from '@/lib/fechas'
import { rutaEntrenarHibrido, rutaResultadoHibrido } from '../rutas'

/** Resumen de una sesión por bloques asignada: lo que hay que hacer y el botón para empezar. */
export default function SesionHibrida() {
  const { asignacionId = '' } = useParams()
  const enLinea = useEnLinea()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { sesion } = useSesion()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const sesiones = useSesionesHibridasDelCliente(cliente.data?.id)
  const biblioteca = useBiblioteca()
  const [ficha, setFicha] = React.useState<MovimientoBiblioteca | null>(null)
  const [tecnica, setTecnica] = React.useState(false)
  const cerrarFicha = React.useCallback(() => setFicha(null), [])
  const cerrarTecnica = React.useCallback(() => setTecnica(false), [])

  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const volver = () => (ubicacion.key !== 'default' ? navegar(-1) : navegar('/cliente/entrenamientos'))
  const contenedor = (hijos: React.ReactNode) => (
    <div className="min-h-dvh bg-fondo">
      <div className="mx-auto max-w-[480px] px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(env(safe-area-inset-bottom)+8.5rem)]">
        {!enLinea && <AvisoSinConexion />}
        {hijos}
      </div>
    </div>
  )

  if (cliente.isError || sesiones.isError || biblioteca.isError) return contenedor(<EstadoError alReintentar={() => void sesiones.refetch()} />)
  if (cliente.isPending || sesiones.isPending || biblioteca.isPending) return contenedor(<EstadoCarga etiqueta="Abriendo la sesión" />)

  const item = sesiones.data?.find((s) => s.asignacion.id === asignacionId)
  if (!item) {
    return contenedor(
      <EstadoVacio
        titulo="No encontramos esta sesión"
        texto="Puede que tu entrenador la haya quitado."
        accion={
          <Link to="/cliente/entrenamientos" className="text-[15px] underline underline-offset-4">
            Ver mis entrenamientos
          </Link>
        }
      />,
    )
  }

  const { asignacion, plan, ejecucion } = item
  const hoy = aFechaISO(new Date())
  const disponible = sesionDisponible(asignacion.fecha, hoy)
  const fecha = desdeFechaISO(asignacion.fecha)
  const etiquetaFecha = `${conMayuscula(nombreDia(fecha, 'long'))} ${fechaDiaMes(asignacion.fecha)}`
  const terminada = ejecucion?.estado === 'completada'
  const enCurso = ejecucion?.estado === 'en_curso'

  const movimientosDelPlan = [...new Set(plan.bloques.flatMap((b) => b.pasos.map((p) => p.movimientoId)))]
    .map((id) => movimientoPorId(biblioteca.data, id))
    .filter((m): m is MovimientoBiblioteca => !!m)

  return contenedor(
    <>
      <ResumenSesionHibrida
        plan={plan}
        movimientos={biblioteca.data}
        etiquetaFecha={etiquetaFecha}
        estado={
          terminada
            ? { texto: 'Completada', listo: true }
            : enCurso
              ? { texto: 'En curso', listo: false }
              : disponible
                ? { texto: 'Listo para empezar', listo: true }
                : { texto: `Disponible el ${fechaDiaMes(asignacion.fecha)}`, listo: false }
        }
        alVerMovimiento={setFicha}
        inicioEncabezado={
          <button type="button" onClick={volver} aria-label="Volver" className="-ml-1 flex size-10 shrink-0 items-center justify-center rounded-full text-tinta">
            <ChevronLeft aria-hidden className="size-6" strokeWidth={2} />
          </button>
        }
      />

      <div
        data-ocultar-con-teclado
        className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(to_top,var(--fondo)_78%,transparent)] pt-6 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
      >
        <div className="mx-auto max-w-[480px] px-4 text-center">
          {terminada ? (
            <Boton ancho onClick={() => navegar(rutaResultadoHibrido(ejecucion!.id))}>
              Ver resultados
            </Boton>
          ) : disponible ? (
            <Boton ancho onClick={() => navegar(rutaEntrenarHibrido(asignacion.id))}>
              {enCurso ? 'Continuar entrenamiento' : 'Comenzar entrenamiento'}
            </Boton>
          ) : (
            <>
              <Boton ancho disabled>
                Comenzar entrenamiento
              </Boton>
              <p className="mt-2 text-[13px] text-tinta-suave">Se habilita el {fechaDiaMes(asignacion.fecha)}.</p>
            </>
          )}
          {movimientosDelPlan.length > 0 && (
            <button type="button" onClick={() => setTecnica(true)} className="mt-2 h-9 text-[15px] underline underline-offset-4">
              Ver técnica
            </button>
          )}
        </div>
      </div>

      {tecnica && (
        <Hoja idTitulo="titulo-tecnica" titulo="Técnica de los movimientos" alCerrar={cerrarTecnica}>
          <ul className="mt-3 divide-y divide-linea">
            {movimientosDelPlan.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    setTecnica(false)
                    setFicha(m)
                  }}
                  className="flex w-full items-center gap-3 py-2.5 text-left"
                >
                  {m.origen === 'general' ? (
                    <MiniaturaEjercicio claveFoto={m.claveFoto} nombre={m.nombre} className="aspect-video w-[88px] shrink-0 rounded-[10px]" />
                  ) : (
                    <FotoMovimiento movimientoId={m.id} nombre={m.nombre} conAviso={false} className="w-[88px] shrink-0" />
                  )}
                  <span className="text-[15px] font-medium">{m.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
        </Hoja>
      )}
      {ficha && <FichaMovimiento movimiento={ficha} alCerrar={cerrarFicha} />}
    </>,
  )
}
