import * as React from 'react'
import { Check } from 'lucide-react'
import QRCode from 'qrcode'
import { useSesion } from '@/core/auth/contexto'
import { MARCA } from '@/core/theme/marca'
import { SEGUNDOS_POR_VENTANA, ventanaQr } from '@/domain/acceso'
import { useCodigoQr, useDatosSocio } from '@/features/socio/usar-socio'
import { diaBarraMes } from '@/features/inicio/cifras'
import { cn } from '@/lib/cn'
import { aFechaISO } from '@/lib/fechas'
import { useBrilloAlMaximo } from '@/lib/use-nativo'

function useAhora(intervaloMs: number) {
  const [ahora, setAhora] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs)
    return () => window.clearInterval(id)
  }, [intervaloMs])
  return ahora
}

/** Acceso al club: el QR que se muestra en el lector de la entrada, renovado cada 30 s. */
export default function Acceso() {
  const { sesion } = useSesion()
  // En el iPhone, el brillo al máximo para que el lector de la entrada lo tome rápido.
  useBrilloAlMaximo()
  const ahora = useAhora(1000)
  const { ventana, segundosRestantes } = ventanaQr(ahora)
  const [svg, setSvg] = React.useState<string | null>(null)
  const socio = useDatosSocio()
  const qr = useCodigoQr(ventana)
  const codigo = qr.data?.codigo

  React.useEffect(() => {
    if (!codigo) return
    let vigente = true
    void QRCode.toString(codigo, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }).then(
      (s) => vigente && setSvg(s),
    )
    return () => {
      vigente = false
    }
  }, [codigo])

  // La cuota: la misma que muestra Inicio (en la demo, la del socio de prueba).
  const cuota = socio.data?.cuotaVence ?? null
  const vencida = cuota != null && cuota < aFechaISO(new Date(ahora))

  return (
    <div className="animate-aparecer">
      <header className="pt-[calc(env(safe-area-inset-top)+8px)]">
        <p className="text-[13px] text-tinta-suave">{MARCA.nombreCompleto}</p>
        <h1 className="font-display text-[30px] leading-tight font-normal tracking-[-0.01em]">Acceso</h1>
      </header>

      <section aria-label="Código QR de acceso" className="mt-5 rounded-[16px] border border-linea bg-tarjeta">
        <div className="flex flex-col items-center px-5 pt-6 pb-5">
          <div className="rounded-[16px] border border-linea bg-white p-4">
            {svg ? (
              <div role="img" aria-label={`Código QR de ${sesion?.nombre ?? 'socio'}`} className="size-[216px] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
            ) : (
              <div aria-hidden className="size-[216px]" />
            )}
          </div>
          <p className="mt-5 text-[18px] font-semibold tracking-[-0.01em]">{sesion?.nombre}</p>
          {socio.data?.numero && (
            <p className="mt-0.5 text-[14px] text-tinta-suave">
              Socio N.º {socio.data.numero}
              {socio.data.plan && <> · {socio.data.plan}</>}
            </p>
          )}
          {qr.isError && !codigo && (
            <p role="alert" className="mt-3 max-w-[260px] text-center text-[14px] text-peligro">
              No pudimos traer tu QR. Revisá la conexión.
            </p>
          )}
          <div className="mt-4 w-[216px]">
            <div aria-hidden className="h-[3px] overflow-hidden rounded-full bg-linea">
              <div className="h-full rounded-full bg-marca-elegido transition-[width] duration-1000 ease-linear" style={{ width: `${(segundosRestantes / SEGUNDOS_POR_VENTANA) * 100}%` }} />
            </div>
            <p className="mt-2 text-center text-[13px] text-tinta-tenue tabular-nums" aria-live="polite">
              Se renueva en {segundosRestantes} s
            </p>
          </div>
        </div>
        {cuota && (
          <p className={cn('flex items-center gap-2 border-t border-linea px-5 py-3.5 text-[15px]', vencida ? 'text-peligro' : 'text-marca-elegido')}>
            {vencida ? (
              <>Cuota vencida el {diaBarraMes(cuota)}: pagala en la recepción.</>
            ) : (
              <>
                <Check aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
                Cuota al día hasta el {diaBarraMes(cuota)}
              </>
            )}
          </p>
        )}
      </section>

      {socio.data && !socio.data.qrDisponible && socio.data.motivoQr && !vencida && (
        <p className="mt-4 text-center text-[14px] text-peligro">{socio.data.motivoQr}</p>
      )}
      <p className="mt-4 text-center text-[14px] text-tinta-suave">Mostralo en la recepción al entrar. Sirve una sola vez.</p>
      {sesion?.demo && <p className="mt-2 text-center text-[13px] text-tinta-tenue">Demostración: este QR no abre la puerta del club.</p>}
    </div>
  )
}
