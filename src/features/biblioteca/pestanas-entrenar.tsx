import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/cn'

/** Encabezado de Entrenar con sus dos bibliotecas: Rutinas y Ejercicios (pestañas subrayadas). */
export function EncabezadoEntrenar({ rutinas, ejercicios }: { rutinas: string; ejercicios: string }) {
  const { pathname } = useLocation()
  const enEjercicios = pathname.endsWith('/ejercicios')
  const pestana = (activa: boolean) =>
    cn(
      '-mb-px flex h-11 items-center border-b-2 text-[15px] transition-colors duration-200',
      activa ? 'border-marca-elegido font-semibold text-marca-elegido' : 'border-transparent font-medium text-tinta-suave',
    )
  return (
    <header className="animate-aparecer pt-[calc(env(safe-area-inset-top)+8px)]">
      <h1 className="text-[28px] leading-none tracking-[-0.02em]">Entrenar</h1>
      <div role="tablist" aria-label="Bibliotecas" className="mt-4 flex gap-6 border-b border-linea">
        <Link to={rutinas} role="tab" aria-selected={!enEjercicios} className={pestana(!enEjercicios)}>
          Rutinas
        </Link>
        <Link to={ejercicios} role="tab" aria-selected={enEjercicios} className={pestana(enEjercicios)}>
          Ejercicios
        </Link>
      </div>
    </header>
  )
}
