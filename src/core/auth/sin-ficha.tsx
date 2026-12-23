import * as React from 'react'
import { MARCA } from '@/core/theme/marca'
import { Boton } from '@/core/ui/boton'
import { useSesion } from './contexto'

const TEXTOS: Record<string, { titulo: string; texto: (email: string) => string }> = {
  no_encontrado: {
    titulo: 'No encontramos tu ficha',
    texto: (email) => `Ninguna ficha del club tiene el mail ${email}. Pedí en la recepción que lo carguen en tu ficha y volvé a entrar.`,
  },
  varios: {
    titulo: 'Tu mail está en más de una ficha',
    texto: () => 'Pedí en la recepción que lo revisen: cada mail va en una sola ficha. Después volvé a entrar.',
  },
  equipo: {
    titulo: 'Esta es una cuenta del equipo',
    texto: () => 'La app es para los socios. El equipo entra al panel del club.',
  },
  sin_mail: {
    titulo: 'Falta confirmar tu mail',
    texto: () => 'Entrá de nuevo con el código que te llega por mail.',
  },
  sin_conexion: {
    titulo: 'No hay conexión',
    texto: () => 'No pudimos llegar al club. Revisá internet y volvé a intentar.',
  },
}

/** La cuenta entró pero no tiene una ficha de socio vinculada: qué pasó y qué hacer. */
export function SinFicha() {
  const { sesion, salir } = useSesion()
  const [saliendo, setSaliendo] = React.useState(false)
  const t = TEXTOS[sesion?.motivoSinFicha ?? ''] ?? TEXTOS.no_encontrado!
  const sinConexion = sesion?.motivoSinFicha === 'sin_conexion'
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <p className="text-[13px] tracking-[0.14em] text-tinta-suave uppercase">{MARCA.nombreCompleto}</p>
      <h1 className="mt-2 font-display text-[30px] leading-tight font-normal tracking-[-0.01em]">{t.titulo}</h1>
      <p className="mt-3 text-[15px] text-tinta-suave">{t.texto(sesion?.email ?? 'que usaste')}</p>
      <div className="mt-8 flex gap-3">
        {sinConexion && (
          <Boton className="h-12 flex-1" onClick={() => window.location.reload()}>
            Reintentar
          </Boton>
        )}
        <Boton
          variante={sinConexion ? 'secundario' : 'primario'}
          className="h-12 flex-1"
          disabled={saliendo}
          onClick={async () => {
            setSaliendo(true)
            await salir()
          }}
        >
          {sinConexion ? 'Salir' : 'Entrar con otro mail'}
        </Boton>
      </div>
    </main>
  )
}
