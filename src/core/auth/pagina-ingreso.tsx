import * as React from 'react'
import { tocar } from '@/core/tacto/vibrar'
import { useSinGestoVolver } from '@/core/tacto/gesto-volver'
import * as z from 'zod/mini'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useSesion } from './contexto'
import { AvisoIngreso, BotonBlanco, claseCampoVidrio, FondoIngreso } from './fondo-ingreso'
import { limpiarCodigo } from './textos-ingreso'

const esquemaEmail = z.email('Escribí un mail válido.')
const ESPERA_REENVIO = 60

/**
 * Ingreso del socio (solo con la base real): su mail y un código de 6 números
 * que le llega por mail. Sin contraseñas. La primera vez la cuenta se vincula
 * con su ficha del club por el mail.
 */
export function PaginaIngreso({ destino }: { destino: string }) {
  useSinGestoVolver()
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
    void tocar(fallo ? 'error' : 'confirmacion')
    setEnviando(false)
    if (fallo) return setError(fallo)
    navegar(destino, { replace: true })
  }

  return (
    <FondoIngreso>
      {paso === 'mail' ? (
        <>
          <h1 className="font-display text-[38px] leading-[1.08] font-light tracking-[-0.01em]">
            Tu rutina, tu QR
            <br />y tu progreso.
          </h1>
          <p className="mt-3.5 text-[15px] leading-relaxed text-white/80">Entrá con el mail que tenés registrado en el club. Te mandamos un código.</p>
          <form onSubmit={mandar} className="mt-7 space-y-4" noValidate>
            <label className="block">
              <span className="text-[13px] text-white/75">Mail</span>
              <input
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="tu@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={claseCampoVidrio}
              />
            </label>
            {error && <AvisoIngreso>{error}</AvisoIngreso>}
            <BotonBlanco type="submit" disabled={enviando}>
              {enviando ? 'Mandando…' : 'Mandame el código'}
            </BotonBlanco>
          </form>
        </>
      ) : (
        <>
          <h1 className="font-display text-[38px] leading-[1.08] font-light tracking-[-0.01em]">Revisá tu mail</h1>
          <p className="mt-3.5 text-[15px] leading-relaxed text-white/80">
            Te mandamos un código de 6 números a <span className="font-medium text-white">{email.trim()}</span>. Si no aparece, mirá en correo no deseado.
          </p>
          <form onSubmit={entrar} className="mt-7 space-y-4" noValidate>
            <label className="block">
              <span className="text-[13px] text-white/75">Código</span>
              <input
                ref={campoCodigo}
                name="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                data-campo-grande
                value={codigo}
                onChange={(e) => setCodigo(limpiarCodigo(e.target.value))}
                className={`${claseCampoVidrio} h-14 text-center font-display text-[28px] tracking-[0.3em] tabular-nums`}
              />
            </label>
            {error && <AvisoIngreso>{error}</AvisoIngreso>}
            <BotonBlanco type="submit" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </BotonBlanco>
          </form>
          <div className="mt-4 flex items-center justify-between text-[14px]">
            <button
              type="button"
              className="min-h-11 text-white/75 underline-offset-4 hover:underline"
              onClick={() => {
                setPaso('mail')
                setError(null)
              }}
            >
              Cambiar el mail
            </button>
            <button type="button" className="min-h-11 font-medium text-white underline-offset-4 hover:underline disabled:font-normal disabled:text-white/55 disabled:no-underline" disabled={espera > 0 || enviando} onClick={() => void mandar()}>
              {espera > 0 ? `Pedir otro en ${espera} s` : 'Pedir otro código'}
            </button>
          </div>
        </>
      )}
    </FondoIngreso>
  )
}
