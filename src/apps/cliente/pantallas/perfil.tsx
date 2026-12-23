import { ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { Boton } from '@/core/ui/boton'
import { MARCA } from '@/core/theme/marca'
import { cambiarEscenario, escenarioDemo } from '@/demo/escenario'
import { useDatosSocio } from '@/features/socio/usar-socio'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { SelectorPreferenciaFotos } from '@/features/imagenes/selector-preferencia'
import { cn } from '@/lib/cn'
import { aFechaISO, desdeFechaISO } from '@/lib/fechas'
import { iniciales } from '@/lib/saludo'

const fechaDiaMesLarga = (iso: string) => desdeFechaISO(iso).toLocaleDateString('es-UY', { day: 'numeric', month: 'long' })
import { rutaElegirPlan } from '../rutas'

export default function PerfilCliente() {
  const { sesion, salir } = useSesion()
  const navegar = useNavigate()
  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const asignaciones = useAsignacionesDelCliente(cliente.data?.id)
  const socio = useDatosSocio()
  if (!sesion) return null
  const hoy = new Date()
  const datos = socio.data
  const cuota = datos?.cuotaVence ?? null
  const cuotaTexto = cuota && (cuota < aFechaISO(hoy) ? 'Vencida el ' : 'Al día hasta el ') + fechaDiaMesLarga(cuota)
  const propio = asignaciones.data?.find((a) => a.origen === 'socio')
  const escenario = sesion.demo ? escenarioDemo() : null
  const probar = (e: 'normal' | 'sin-rutina' | 'cuota-vencida') =>
    cambiarEscenario(e, () => {
      navegar('/cliente', { replace: true })
      window.setTimeout(() => window.location.reload(), 0)
    })

  return (
    <div className="space-y-8">
      <header className="animate-aparecer flex items-center gap-4 pt-[calc(env(safe-area-inset-top)+8px)]">
        <span className="flex size-16 items-center justify-center rounded-full border border-linea-fuerte text-[18px] font-semibold leading-tight tracking-[-0.02em]">
          {iniciales(sesion.nombre)}
        </span>
        <div>
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{sesion.nombre}</h1>
          {datos?.numero && (
            <p className="mt-1.5 text-[13px] whitespace-nowrap text-tinta-suave">
              Socio N.º {datos.numero} · {MARCA.nombreCompleto}
            </p>
          )}
        </div>
      </header>
      {datos && (
        <section>
          <ul aria-label="Tu plan" className="border-t border-linea text-[15px]">
            {[
              ['Plan', datos.plan ?? '—'],
              ['Entrenador', datos.entrenador ?? 'Sin asignar'],
              ['Cuota', cuotaTexto ?? '—'],
            ].map(([etiqueta, valor]) => (
              <li key={etiqueta} className="flex items-center justify-between gap-4 border-b border-linea py-3.5">
                <span className="text-tinta-suave">{etiqueta}</span>
                <span className={cn('font-medium', etiqueta === 'Cuota' && (cuota && cuota < aFechaISO(hoy) ? 'text-peligro' : 'text-marca-elegido'))}>{valor}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[14px] text-tinta-suave">Se paga en la recepción o por transferencia.</p>
          {sesion.demo && <p className="mt-1 text-[13px] text-tinta-tenue">Datos de demostración.</p>}
        </section>
      )}
      {propio && (
        <section aria-labelledby="titulo-mi-plan">
          <h2 id="titulo-mi-plan" className="text-[13px] text-tinta-suave">
            Tu plan
          </h2>
          <Link to={rutaElegirPlan()} className="mt-1 flex min-h-[52px] items-center justify-between gap-3 border-y border-linea text-[15px] active:opacity-70">
            <span className="min-w-0 truncate font-medium">{propio.plantilla.nombre}</span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-tinta-suave">
              Cambiar de plan
              <ChevronRight className="size-4" aria-hidden />
            </span>
          </Link>
        </section>
      )}
      <SelectorPreferenciaFotos />
      {sesion.demo && (
        <section aria-labelledby="titulo-demo">
          <h2 id="titulo-demo" className="text-[13px] text-tinta-suave">
            Demostración
          </h2>
          <div className="mt-1 border-t border-linea text-[15px]">
            {[
              escenario === 'sin-rutina'
                ? { texto: 'Ver al socio con profe', alTocar: () => probar('normal') }
                : { texto: 'Ver un socio sin rutina', alTocar: () => probar('sin-rutina') },
              escenario === 'cuota-vencida'
                ? { texto: 'Ver la cuota al día', alTocar: () => probar('normal') }
                : { texto: 'Ver la cuota vencida', alTocar: () => probar('cuota-vencida') },
            ].map((f) => (
              <button
                key={f.texto}
                type="button"
                onClick={f.alTocar}
                className="flex min-h-[52px] w-full items-center justify-between gap-4 border-b border-linea text-left active:opacity-70"
              >
                <span>{f.texto}</span>
                <ChevronRight aria-hidden className="size-4 text-tinta-suave" />
              </button>
            ))}
          </div>
        </section>
      )}
      {!sesion.demo && (
        <Boton variante="secundario" ancho onClick={() => void salir()}>
          Cerrar sesión
        </Boton>
      )}
    </div>
  )
}
