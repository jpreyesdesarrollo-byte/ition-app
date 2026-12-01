import { aplicar, crearSesion } from '@/domain/sesion-activa'
import { crearAlmacenSesiones } from './almacen-local'

function sesion(id: string, fecha: string, diaId = 'd1') {
  return crearSesion({
    id,
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId,
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha,
    ejercicios: [
      {
        id: 'ea1',
        ejercicio: { id: 'e1', nombre: 'Press de banca' },
        orden: 1,
        series: 2,
        repeticionesMin: 8,
        repeticionesMax: 12,
        descansoSegundos: 90,
        cargaSugerida: 60,
        unidadCarga: 'kg',
      },
    ],
    // La sesión se crea el mismo día de su fecha (no se crean sesiones anticipadas).
    ahora: new Date(`${fecha}T10:00:00`),
    nuevoId: () => crypto.randomUUID(),
  })
}

describe('almacén local de sesiones (IndexedDB)', () => {
  it('guarda y recupera la sesión completa', async () => {
    const almacen = crearAlmacenSesiones()
    const s = sesion('s1', '2026-11-16')
    await almacen.guardar(s)
    expect(await almacen.obtener('s1')).toEqual(s)
    // Otra instancia (como después de recargar) ve lo mismo.
    expect(await crearAlmacenSesiones().obtener('s1')).toEqual(s)
  })

  it('encuentra la sesión en curso de ese día y esa fecha, no las terminadas', async () => {
    const almacen = crearAlmacenSesiones()
    const terminada = aplicar(sesion('s1', '2026-11-16'), { tipo: 'sesion.finalizar' }, new Date('2026-11-16T11:00:00Z'))
    await almacen.guardar(terminada)
    expect(await almacen.enCurso('c1', 'a1', 'd1', '2026-11-16')).toBeNull()
    await almacen.guardar(sesion('s2', '2026-11-16'))
    expect((await almacen.enCurso('c1', 'a1', 'd1', '2026-11-16'))?.id).toBe('s2')
    expect(await almacen.enCurso('c1', 'a1', 'd1', '2026-11-17')).toBeNull()
  })

  it('lista por rango de fechas y sugiere lo de la última sesión completada', async () => {
    const almacen = crearAlmacenSesiones()
    let s = sesion('s1', '2026-11-10')
    s = aplicar(
      s,
      {
        tipo: 'serie.valor',
        ejercicio: 0,
        serie: 1,
        campo: 'carga',
        valor: 65,
      },
      new Date(),
    )
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, new Date())
    s = aplicar(s, { tipo: 'sesion.finalizar' }, new Date())
    await almacen.guardar(s)
    await almacen.guardar(sesion('s2', '2026-11-20'))
    expect((await almacen.entreFechas('c1', '2026-11-09', '2026-11-15')).map((x) => x.id)).toEqual(['s1'])
    expect((await almacen.sugerencias('c1', 'd1')).get('ea1')).toEqual([{ cantidad: 12, carga: 65 }])
  })
})
