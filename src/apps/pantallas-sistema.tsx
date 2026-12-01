import { Link, Navigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { EstadoCarga } from '@/core/ui/estados'

/** «/»: lleva a la experiencia que corresponde al rol. */
export function RedireccionInicio() {
  const { sesion, cargando } = useSesion()
  if (cargando) return <EstadoCarga etiqueta="Recuperando tu sesión" />
  if (!sesion) return <Navigate to="/ingresar" replace />
  return <Navigate to={sesion.rol === 'entrenador' ? '/entrenador' : '/cliente'} replace />
}

export function NoEncontrada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">No encontramos esta página</h1>
      <Link to="/" className="text-[15px] underline underline-offset-4">
        Volver al inicio
      </Link>
    </main>
  )
}

/** La app no arranca sin una configuración válida: nunca se conecta «a cualquier lado». */
export function ConfiguracionInvalida({ problemas }: { problemas: string[] }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 px-6">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">Configuración incompleta</h1>
      <p className="text-[15px] text-tinta-suave">La app no se inició para no conectarse a una base equivocada. Revisá el archivo .env.local:</p>
      <ul className="space-y-2 border-t border-linea pt-4 text-[14px]">
        {problemas.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </main>
  )
}
