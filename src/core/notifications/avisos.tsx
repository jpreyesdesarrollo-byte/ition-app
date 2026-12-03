import * as React from 'react'

/**
 * Avisos breves dentro de la app (por ejemplo, «todavía no disponible»).
 * Las notificaciones al celular y los avisos de versión llegan en otra etapa.
 */
interface Aviso {
  id: number
  texto: string
}

interface ContextoAvisos {
  avisar: (texto: string) => void
}

const Contexto = React.createContext<ContextoAvisos | null>(null)

const DURACION_MS = 3200

export function AvisosProvider({ children }: { children: React.ReactNode }) {
  const [aviso, setAviso] = React.useState<Aviso | null>(null)
  const temporizador = React.useRef<number | undefined>(undefined)

  const avisar = React.useCallback((texto: string) => {
    window.clearTimeout(temporizador.current)
    setAviso({ id: Date.now(), texto })
    temporizador.current = window.setTimeout(() => setAviso(null), DURACION_MS)
  }, [])

  React.useEffect(() => () => window.clearTimeout(temporizador.current), [])

  const valor = React.useMemo(() => ({ avisar }), [avisar])

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--alto-nav)+14px+env(safe-area-inset-bottom)+0.75rem)] z-50 flex justify-center px-5"
      >
        {aviso && (
          <p
            key={aviso.id}
            role="status"
            className="animate-deslizar max-w-[340px] rounded-md bg-tinta/90 px-4 py-2.5 text-center text-[13px] leading-snug text-tinta-invertida backdrop-blur-sm"
          >
            {aviso.texto}
          </p>
        )}
      </div>
    </Contexto.Provider>
  )
}

export function useAvisos(): ContextoAvisos {
  const ctx = React.useContext(Contexto)
  if (!ctx) throw new Error('useAvisos tiene que usarse dentro de AvisosProvider.')
  return ctx
}

/** Texto único para controles que todavía no funcionan. */
export const TEXTO_NO_DISPONIBLE = 'Disponible en una próxima etapa.'
