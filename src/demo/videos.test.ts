import { ASIGNACIONES_DEMO } from '@/demo/datos'
import catalogo from '@/demo/catalogo.json'
import { plantillaDeCatalogo, type ItemCatalogo } from '@/features/catalogo/convertir'
import { fotoDeEjercicio } from '@/features/imagenes/biblioteca'

// Para mostrar la app: cada ejercicio de cada rutina (las del profe en la demo y
// las del club) tiene su video.
const sinVideo = (nombre: string, ejercicios: { ejercicio: { nombre: string; claveFoto?: string | null } }[]) =>
  ejercicios.filter((e) => !fotoDeEjercicio(e.ejercicio.claveFoto, 'masculina')?.video).map((e) => `${nombre}: ${e.ejercicio.nombre}`)

describe('videos de las rutinas', () => {
  it('las rutinas del profe en la demo tienen video en cada ejercicio', () => {
    const faltan = ASIGNACIONES_DEMO.flatMap((a) => a.plantilla.dias.flatMap((d) => sinVideo(`${a.plantilla.nombre} · ${d.nombre}`, d.ejercicios)))
    expect(faltan).toEqual([])
  })

  it('los planes y las rutinas del club tienen video en cada ejercicio', () => {
    const c = catalogo as { planes: ItemCatalogo[]; sueltos: ItemCatalogo[] }
    const faltan = [...c.planes, ...c.sueltos].flatMap((item) => {
      const p = plantillaDeCatalogo(item)
      return p.dias.flatMap((d) => sinVideo(`${item.nombre} · ${d.nombre}`, d.ejercicios))
    })
    expect(faltan).toEqual([])
  })
})
