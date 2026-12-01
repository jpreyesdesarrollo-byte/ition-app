import * as React from 'react'
import QRCode from 'qrcode'
import { useSesion } from '@/core/auth/contexto'
import { MARCA } from '@/core/theme/marca'
import { codigoQrDemo, SEGUNDOS_POR_VENTANA, ventanaQr } from '@/domain/acceso'

/** Credencial de ejemplo: en la app real la da la base con `mi_qr()`. */
const CREDENCIAL_DEMO = 'demo-0173'

function useAhora(intervaloMs: number) {
  const [ahora, setAhora] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs)
    return () => window.clearInterval(id)
  }, [intervaloMs])
  return ahora
}

function fechaCorta(d: Date) {
  return d.toLocaleDateString('es-UY', { day: 'numeric', month: 'numeric' })
}

/** Acceso al club: el QR que se muestra en el lector de la entrada, renovado cada 30 s. */
export default function Acceso() {
  const { sesion } = useSesion()
  const ahora = useAhora(1000)
  const { ventana, segundosRestantes } = ventanaQr(ahora)
  const [svg, setSvg] = React.useState<string | null>(null)

  React.useEffect(() => {
    let vigente = true
    void QRCode.toString(codigoQrDemo(CREDENCIAL_DEMO, ventana), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }).then(
      (s) => vigente && setSvg(s),
    )
    return () => {
      vigente = false
    }
  }, [ventana])

  // Demostración: la cuota vence en 11 días.
  const venceCuota = fechaCorta(new Date(ahora + 11 * 86_400_000))

  return (
    <div className="animate-aparecer">
      <header className="pt-2">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">Acceso</h1>
        <p className="mt-1 text-[15px] text-tinta-suave">Mostralo en el lector de la entrada.</p>
      </header>

      <section aria-label="Código QR de acceso" className="mt-8 flex flex-col items-center">
        <div className="rounded-[16px] border border-linea bg-white p-5">
          {svg ? (
            <div role="img" aria-label={`Código QR de ${sesion?.nombre ?? 'socio'}`} className="size-[232px] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <div aria-hidden className="size-[232px]" />
          )}
        </div>
        <div className="mt-5 w-[272px]">
          <div aria-hidden className="h-[3px] overflow-hidden rounded-full bg-linea">
            <div className="h-full rounded-full bg-tinta transition-[width] duration-1000 ease-linear" style={{ width: `${(segundosRestantes / SEGUNDOS_POR_VENTANA) * 100}%` }} />
          </div>
          <p className="mt-2 text-center text-[13px] text-tinta-tenue tabular-nums" aria-live="polite">
            Se renueva en {segundosRestantes} s
          </p>
        </div>
      </section>

      <dl className="mt-8 border-t border-linea text-[15px]">
        <div className="flex items-center justify-between gap-4 border-b border-linea py-3.5">
          <dt className="text-tinta-suave">Cuota</dt>
          <dd className="flex items-center gap-2 font-medium">
            <span aria-hidden className="size-[7px] rounded-full bg-hecho" />
            Al día hasta el {venceCuota}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-linea py-3.5">
          <dt className="text-tinta-suave">Socio</dt>
          <dd className="font-medium">{sesion?.nombre}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-linea py-3.5">
          <dt className="text-tinta-suave">Club</dt>
          <dd className="font-medium">{MARCA.nombreCompleto}</dd>
        </div>
      </dl>

      {sesion?.demo && <p className="mt-5 text-[13px] text-tinta-tenue">Demostración: este QR no abre la puerta del club.</p>}
    </div>
  )
}
