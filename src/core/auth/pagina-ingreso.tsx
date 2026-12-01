import * as React from 'react'
import * as z from 'zod/mini'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Boton } from '@/core/ui/boton'
import { useSesion } from './contexto'

const esquema = z.object({
  email: z.email('Escribí un email válido.'),
  clave: z.string().check(z.minLength(1, 'Escribí tu contraseña.')),
})

/** Ingreso con email y contraseña (solo en modo supabase). */
export function PaginaIngreso({ destino }: { destino: string }) {
  const { sesion, ingresar } = useSesion()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [error, setError] = React.useState<string | null>(null)
  const [enviando, setEnviando] = React.useState(false)

  if (sesion?.demo) return <Navigate to={destino} replace />
  if (sesion) return <Navigate to={(ubicacion.state as { desde?: string } | null)?.desde ?? destino} replace />

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = Object.fromEntries(new FormData(e.currentTarget))
    const r = esquema.safeParse(datos)
    if (!r.success) return setError(r.error.issues[0]?.message ?? 'Revisá los datos.')
    setEnviando(true)
    const { error: fallo } = await ingresar(r.data.email, r.data.clave)
    setEnviando(false)
    if (fallo) return setError(fallo)
    navegar(destino, { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">Ingresar</h1>
      <form onSubmit={enviar} className="mt-10 space-y-6" noValidate>
        <Campo nombre="email" etiqueta="Email" tipo="email" autoComplete="email" />
        <Campo nombre="clave" etiqueta="Contraseña" tipo="password" autoComplete="current-password" />
        {error && (
          <p role="alert" className="text-sm text-peligro">
            {error}
          </p>
        )}
        <Boton type="submit" ancho disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </Boton>
      </form>
    </main>
  )
}

function Campo(props: { nombre: string; etiqueta: string; tipo: string; autoComplete: string }) {
  return (
    <label className="block">
      <span className="text-[13px] text-tinta-suave">{props.etiqueta}</span>
      <input
        name={props.nombre}
        type={props.tipo}
        autoComplete={props.autoComplete}
        className="mt-2 block h-12 w-full border-0 border-b border-linea-fuerte bg-transparent px-0 text-[16px] outline-none focus:border-tinta"
      />
    </label>
  )
}
