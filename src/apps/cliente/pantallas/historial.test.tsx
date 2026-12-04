import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { aplicar, crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { montarCliente } from '@/test/montar'
import { rutaHistorial } from '../rutas'

const fuerza = ASIGNACIONES_DEMO[0]!
const movilidad = ASIGNACIONES_DEMO[1]!

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 16, 12))
})
afterEach(() => vi.useRealTimers())

/** Una sesión completada: programada en `fecha`, hecha en `hecha` (por defecto, el mismo día). */
function completada(nombre: string, fecha: string, hecha = fecha): SesionActiva {
  const a = [fuerza, movilidad].find((x) => x.plantilla.dias.some((d) => d.nombre === nombre))!
  const d = a.plantilla.dias.find((x) => x.nombre === nombre)!
  let s = crearSesion({
    id: `s-${nombre}-${fecha}`,
    clienteId: CLIENTE_DEMO.id,
    asignacionId: a.id,
    diaId: d.id,
    rutina: d.nombre,
    programa: a.plantilla.nombre,
    fecha,
    ejercicios: d.ejercicios,
    ahora: new Date(`${hecha}T18:00:00`),
    nuevoId: () => crypto.randomUUID(),
  })
  s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, new Date(`${hecha}T18:05:00`))
  return aplicar(s, { tipo: 'sesion.finalizar' }, new Date(`${hecha}T18:45:00`))
}

/** Sin historial de la demo: solo las sesiones que se pasan. */
function con(sesiones: SesionActiva[], asignaciones = ASIGNACIONES_DEMO): Repositorios {
  const base = crearRepositoriosDemo({ sinHistorial: true })
  return {
    ...base,
    asignaciones: { delCliente: async () => asignaciones },
    sesiones: { ...base.sesiones, historial: async () => sesiones },
  }
}

const filas = () => screen.findAllByRole('button', { name: /, completado$/ })

describe('Historial', () => {
  it('agrupa por mes, de lo más reciente a lo más antiguo, con fecha real, rutina, programa, duración y ejercicios', async () => {
    montarCliente(
      con([completada('Piernas', '2026-10-26'), completada('Movilidad activa', '2026-11-14'), completada('Torso', '2026-11-11')]),
      rutaHistorial(),
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument()
    await filas()
    const meses = screen.getAllByRole('heading', { level: 2 })
    // Del año en curso, sin el año; a la derecha, cuántos y cuánto tiempo.
    expect(meses.map((m) => m.textContent)).toEqual(['Noviembre', 'Octubre'])
    expect(screen.getByText('2 entrenamientos · 1 h 30 min')).toBeInTheDocument()
    expect((await filas()).map((f) => f.getAttribute('aria-label'))).toEqual([
      'Sáb 14 nov, Movilidad activa, programa Movilidad, 45 min, 1 ejercicio, completado',
      'Mié 11 nov, Torso, programa Fuerza, 45 min, 1 ejercicio, completado',
      'Lun 26 oct, Piernas, programa Fuerza, 45 min, 1 ejercicio, completado',
    ])
    // Sobre la foto: el período y las cifras de vidrio.
    expect(screen.getByText('Últimos 3 meses', { selector: 'p' })).toBeInTheDocument()
    const resumen = screen.getByRole('region', { name: 'Resumen' })
    expect(within(resumen).getByText('entrenamientos').previousSibling).toHaveTextContent('3')
    expect(within(resumen).getByText('entrenando').previousSibling).toHaveTextContent('2 h 15 min')
    // 3 en 14 semanas (17 ago – 16 nov).
    expect(within(resumen).getByText('por semana').previousSibling).toHaveTextContent('0,2')
    // Sin la etiqueta «Completado» en cada fila: el historial solo tiene completados.
    expect(screen.queryByText('Completado')).not.toBeInTheDocument()
  })

  it('la fecha es la de realización, no la programada', async () => {
    // Programado el viernes 13, hecho el sábado 14.
    montarCliente(con([completada('Cuerpo completo', '2026-11-13', '2026-11-14')]), rutaHistorial())
    expect((await filas())[0]).toHaveAccessibleName(/^Sáb 14 nov, Cuerpo completo/)
  })

  it('no repite una sesión que está en el servidor y en el dispositivo', async () => {
    const s = completada('Torso', '2026-11-11')
    await crearAlmacenSesiones().guardar(aplicar(s, { tipo: 'sesion.sensacion', valor: 'exigente' }, new Date(2026, 10, 11, 19)))
    montarCliente(con([s]), rutaHistorial())
    expect(await filas()).toHaveLength(1)
  })

  it('conserva los entrenamientos de programas finalizados o que ya no están asignados', async () => {
    const sesiones = [completada('Movilidad activa', '2026-11-07'), completada('Torso', '2026-11-11')]
    montarCliente(con(sesiones, [{ ...fuerza, estado: 'finalizada' }]), rutaHistorial())
    const nombres = (await filas()).map((f) => f.getAttribute('aria-label'))
    expect(nombres).toHaveLength(2)
    expect(nombres[1]).toMatch(/Movilidad activa, programa Movilidad/)
  })

  it('filtra por programa y por período, y el resumen sigue al filtro', async () => {
    const usuario = userEvent.setup()
    montarCliente(
      con([completada('Piernas', '2026-08-03'), completada('Movilidad activa', '2026-11-14'), completada('Torso', '2026-11-11')]),
      rutaHistorial(),
    )
    // Arranca en los últimos 3 meses: lo de agosto queda afuera.
    expect(await filas()).toHaveLength(2)
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'Todo el historial')
    expect(await filas()).toHaveLength(3)
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), 'Movilidad')
    expect(await filas()).toHaveLength(1)
    expect(within(screen.getByRole('region', { name: 'Resumen' })).getByText('entrenamiento').previousSibling).toHaveTextContent('1')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), 'Todos los programas')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'Últimos 30 días')
    expect(await filas()).toHaveLength(2)
  })

  it('tocar un entrenamiento abre su resumen con lo registrado', async () => {
    const usuario = userEvent.setup()
    const s = completada('Torso', '2026-11-11')
    const { router } = montarCliente(con([s]), rutaHistorial())
    await usuario.click((await filas())[0]!)
    expect(router.state.location.pathname).toBe(`/cliente/resumen/${s.id}`)
    expect(await screen.findByText(/Torso/)).toBeInTheDocument()
  })

  it('sin entrenamientos todavía, lo dice', async () => {
    montarCliente(con([]), rutaHistorial())
    expect(await screen.findByText('Todavía no hay entrenamientos')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Resumen' })).not.toBeInTheDocument()
    expect(within(document.body).getByRole('link', { name: 'Ver tus entrenamientos' })).toHaveAttribute('href', '/cliente/entrenamientos')
  })
})
