import { Segmentado } from '@/core/ui/segmentado'
import type { VarianteFoto } from './biblioteca'
import { usePreferenciaFotos } from './preferencia'

const OPCIONES: { valor: VarianteFoto; etiqueta: string }[] = [
  { valor: 'femenina', etiqueta: 'Femeninas' },
  { valor: 'masculina', etiqueta: 'Masculinas' },
  { valor: 'neutra', etiqueta: 'Neutras' },
]

/** Elección de las fotos de entrenamiento. La elige la persona: la app no la deduce. */
export function SelectorPreferenciaFotos() {
  const [preferencia, cambiar] = usePreferenciaFotos()
  return (
    <section aria-labelledby="titulo-fotos">
      <h2 id="titulo-fotos" className="text-[17px] font-semibold tracking-[-0.01em]">
        Fotos de entrenamiento
      </h2>
      <div className="mt-3">
        <Segmentado etiquetadoPor="titulo-fotos" opciones={OPCIONES} valor={preferencia} alCambiar={cambiar} />
      </div>
    </section>
  )
}
