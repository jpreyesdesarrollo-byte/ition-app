import * as React from 'react'
import * as z from 'zod/mini'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { MARCA } from '@/core/theme/marca'
import { Boton } from '@/core/ui/boton'
import { useSesion } from './contexto'
import { limpiarCodigo } from './textos-ingreso'

const esquemaEmail = z.email('Escribí un mail válido.')
const ESPERA_REENVIO = 60

/**
 * Ingreso del socio (solo con la base real): su mail y un código de 6 números
 * que le llega por mail. Sin contraseñas. La primera vez la cuenta se vincula
 * con su ficha del club por el mail.
 */
export function PaginaIngreso({ destino }: { destino: string }) {
  const { sesion, pedirCodigo, verificarCodigo } = useSesion()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [paso, setPaso] = React.useState<'mail' | 'codigo'>('mail')
  const [email, setEmail] = React.useState('')
  const [codigo, setCodigo] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [enviando, setEnviando] = React.useState(false)
  const [espera, setEspera] = React.useState(0)
  const campoCodigo = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (espera <= 0) return
    const id = window.setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [espera])

  React.useEffect(() => {
    if (paso === 'codigo') campoCodigo.current?.focus()
  }, [paso])

  if (sesion?.demo) return <Navigate to={destino} replace />
  if (sesion) return <Navigate to={(ubicacion.state as { desde?: string } | null)?.desde ?? destino} replace />

  async function mandar(e?: React.FormEvent) {
    e?.preventDefault()
    const r = esquemaEmail.safeParse(email.trim())
    if (!r.success) return setError(r.error.issues[0]?.message ?? 'Revisá el mail.')
    setError(null)
    setEnviando(true)
    const { error: fallo } = await pedirCodigo(r.data)
    setEnviando(false)
    if (fallo) return setError(fallo)
    setCodigo('')
    setPaso('codigo')
    setEspera(ESPERA_REENVIO)
  }

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    if (codigo.length < 6) return setError('El código tiene 6 números.')
    setError(null)
    setEnviando(true)
    const { error: fallo } = await verificarCodigo(email, codigo)
    setEnviando(false)
    if (fallo) return setError(fallo)
    navegar(destino, { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <p className="text-[13px] tracking-[0.14em] text-tinta-suave uppercase">{MARCA.nombreCompleto}</p>
      {paso === 'mail' ? (
        <>
          <h1 className="mt-2 font-display text-[32px] leading-tight font-normal tracking-[-0.01em]">Entrá a tu cuenta</h1>
          <p className="mt-3 text-[15px] text-tinta-suave">Usá el mail que tenés registrado en el club. Te mandamos un código para entrar.</p>
          <form onSubmit={mandar} className="mt-8 space-y-6" noValidate>
            <label className="block">
              <span className="text-[13px] text-tinta-suave">Mail</span>
              <input
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 block h-12 w-full rounded-[12px] border border-linea-fuerte bg-superficie px-4 text-[16px] outline-none focus:border-marca-elegido"
              />
            </label>
            {error && (
              <p role="alert" className="text-[14px] text-peligro">
                {error}
              </p>
            )}
            <Boton type="submit" ancho disabled={enviando} className="h-12">
              {enviando ? 'Mandando…' : 'Mandame el código'}
            </Boton>
          </form>
        </>
      ) : (
        <>
          <h1 className="mt-2 font-display text-[32px] leading-tight font-normal tracking-[-0.01em]">Revisá tu mail</h1>
          <p className="mt-3 text-[15px] text-tinta-suave">
            Te mandamos un código de 6 números a <span className="font-medium text-tinta">{email.trim()}</span>. Si no aparece, mirá en correo no deseado.
          </p>
          <form onSubmit={entrar} className="mt-8 space-y-6" noValidate>
            <label className="block">
              <span className="text-[13px] text-tinta-suave">Código</span>
              <input
                ref={campoCodigo}
                name="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                value={codigo}
                onChange={(e) => setCodigo(limpiarCodigo(e.target.value))}
                className="mt-2 block h-14 w-full rounded-[12px] border border-linea-fuerte bg-superficie px-4 text-center font-display text-[28px] tracking-[0.3em] tabular-nums outline-none focus:border-marca-elegido"
              />
            </label>
            {error && (
              <p role="alert" className="text-[14px] text-peligro">
                {error}
              </p>
            )}
            <Boton type="submit" ancho disabled={enviando} className="h-12">
              {enviando ? 'Entrando…' : 'Entrar'}
            </Boton>
          </form>
          <div className="mt-6 flex items-center justify-between text-[14px]">
            <button
              type="button"
              className="min-h-11 text-tinta-suave underline-offset-4 hover:underline"
              onClick={() => {
                setPaso('mail')
                setError(null)
              }}
            >
              Cambiar el mail
            </button>
            <button type="button" className="min-h-11 text-marca-elegido underline-offset-4 hover:underline disabled:text-tinta-tenue disabled:no-underline" disabled={espera > 0 || enviando} onClick={() => void mandar()}>
              {espera > 0 ? `Pedir otro en ${espera} s` : 'Pedir otro código'}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
