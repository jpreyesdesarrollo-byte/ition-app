import { Segmentado } from '@/core/ui/segmentado'
import { useTema, type Tema } from './tema'

const OPCIONES: { valor: Tema; etiqueta: string }[] = [
  { valor: 'claro', etiqueta: 'Claro' },
  { valor: 'oscuro', etiqueta: 'Oscuro' },
  { valor: 'sistema', etiqueta: 'Sistema' },
]

export function SelectorTema() {
  const [tema, cambiar] = useTema()
  return (
    <section aria-labelledby="titulo-apariencia">
      <h2 id="titulo-apariencia" className="text-[17px] font-semibold tracking-[-0.01em]">
        Apariencia
      </h2>
      <div className="mt-3">
        <Segmentado etiquetadoPor="titulo-apariencia" opciones={OPCIONES} valor={tema} alCambiar={cambiar} />
      </div>
    </section>
  )
}
