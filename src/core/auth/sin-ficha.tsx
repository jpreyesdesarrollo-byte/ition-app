import * as React from 'react'
import { useSesion } from './contexto'
import { BotonBlanco, FondoIngreso } from './fondo-ingreso'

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
    <FondoIngreso>
      <h1 className="font-display text-[34px] leading-[1.1] font-light tracking-[-0.01em]">{t.titulo}</h1>
      <p className="mt-3.5 text-[15px] leading-relaxed text-white/80">{t.texto(sesion?.email ?? 'que usaste')}</p>
      <div className="mt-7 flex gap-3">
        {sinConexion && (
          <BotonBlanco className="flex-1" onClick={() => window.location.reload()}>
            Reintentar
          </BotonBlanco>
        )}
        <button
          type="button"
          className={`flex h-[52px] flex-1 items-center justify-center rounded-full text-[16px] font-semibold transition-transform active:scale-[.98] disabled:opacity-70 ${sinConexion ? 'border border-white/50 text-white' : 'bg-white text-marca'}`}
          disabled={saliendo}
          onClick={async () => {
            setSaliendo(true)
            await salir()
          }}
        >
          {sinConexion ? 'Salir' : 'Entrar con otro mail'}
        </button>
      </div>
    </FondoIngreso>
  )
}
