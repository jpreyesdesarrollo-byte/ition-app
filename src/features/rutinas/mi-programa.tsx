import { categoriaDePortada } from '@/domain/entrenamiento'
import type { AsignacionRutina } from '@/domain/modelos'
import { FotoDeEntrenamiento } from '@/features/imagenes/foto-de-entrenamiento'

interface Props {
  asignaciones: AsignacionRutina[]
  alAbrir: (asignacion: AsignacionRutina) => void
}

/** Dato del programa (no de una sesión suelta): cuántos días por semana se entrena. */
function resumen(a: AsignacionRutina): string {
  const dias = new Set(a.calendario.map((c) => c.diaSemana)).size
  return dias === 1 ? '1 día por semana' : `${dias} días por semana`
}

/** «Mi programa»: las rutinas asignadas, dos por fila, con el nombre sobre la foto. */
export function MiPrograma({ asignaciones, alAbrir }: Props) {
  return (
    <section aria-labelledby="titulo-programa">
      <div className="flex items-baseline justify-between">
        <h2 id="titulo-programa" className="text-[22px] font-semibold tracking-[-0.02em]">
          Mi programa
        </h2>
        <span className="text-[14px] text-tinta-suave">
          {asignaciones.length} {asignaciones.length === 1 ? 'rutina' : 'rutinas'}
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {asignaciones.map((a) => (
          <li key={a.id} className="min-w-0">
            <button type="button" onClick={() => alAbrir(a)} className="group block w-full text-left">
              <FotoDeEntrenamiento
                categoria={categoriaDePortada(a)}
                fotoPropia={a.plantilla.foto}
                alt={`Fotografía de ${a.plantilla.nombre}`}
                sizes="(min-width: 480px) 218px, calc(50vw - 22px)"
                velo
                className="aspect-[382/264] rounded-md text-white transition-transform duration-300 ease-suave group-active:scale-[0.98]"
              >
                <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
                  <h3 className="truncate text-[16px] leading-tight font-semibold">{a.plantilla.nombre}</h3>
                  <p className="mt-0.5 truncate text-[12.5px] text-white/90">{resumen(a)}</p>
                </div>
              </FotoDeEntrenamiento>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
