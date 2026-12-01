import * as React from 'react'
import { Boton } from './boton'

interface Props {
  children: React.ReactNode
  /** Cambia cuando la pantalla cambia: el error de una pantalla no tapa la siguiente. */
  clave?: string
}

interface Estado {
  error: Error | null
}

/** Error Boundary: un fallo de una pantalla no deja la app en blanco. */
export class LimiteErrores extends React.Component<Props, Estado> {
  override state: Estado = { error: null }

  static getDerivedStateFromError(error: Error): Estado {
    return { error }
  }

  override componentDidUpdate(prev: Props) {
    if (prev.clave !== this.props.clave && this.state.error) this.setState({ error: null })
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ITION] Error en pantalla', error, info.componentStack)
  }

  override render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-start justify-center gap-4 px-6">
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">Algo salió mal</h1>
        <p className="text-[15px] leading-relaxed text-tinta-suave">
          Esta pantalla tuvo un problema. Tus datos no se perdieron.
        </p>
        <Boton onClick={() => this.setState({ error: null })}>Volver a intentar</Boton>
      </div>
    )
  }
}
