import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import type { AsignacionRutina } from '@/domain/modelos'
import { aplicar, crearSesion } from '@/domain/sesion-activa'
import type { Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { montarCliente } from '@/test/montar'
import { rutaEntrenamientos } from '../rutas'

/*
 * Demo: Fuerza (lunes Piernas, miércoles Torso, viernes Cuerpo completo) y
 * Movilidad (sábados). Hoy es el lunes 16/11/2026 al mediodía.
 */
const fuerza = { ...ASIGNACIONES_DEMO[0]!, seguimiento: 'dias_fijos' as const } // esta prueba es de días fijos
const movilidad = ASIGNACIONES_DEMO[1]!
const dia = (a: AsignacionRutina, nombre: string) => a.plantilla.dias.find((d) => d.nombre === nombre)!
const HOY = '2026-11-16'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 16, 12))
})
afterEach(() => vi.useRealTimers())

function conAsignaciones(asignaciones: AsignacionRutina[]): Repositorios {
  const base = crearRepositoriosDemo({ diasFijos: true })
  return { ...base, asignaciones: { delCliente: async () => asignaciones } }
}

async function guardarSesion(a: AsignacionRutina, nombre: string, fecha: string, terminar = false) {
  const d = dia(a, nombre)
  let s = crearSesion({
    id: `s-${nombre}-${fecha}`,
    clienteId: CLIENTE_DEMO.id,
    asignacionId: a.id,
    diaId: d.id,
    rutina: d.nombre,
    programa: a.plantilla.nombre,
    fecha,
    ejercicios: d.ejercicios,
    ahora: new Date(`${fecha}T09:00:00`),
    nuevoId: () => crypto.randomUUID(),
  })
  if (terminar) s = aplicar(s, { tipo: 'sesion.finalizar' }, new Date(`${fecha}T10:00:00`))
  await crearAlmacenSesiones().guardar(s)
  return s
}

const tarjeta = () => screen.findByRole('region', { name: 'Entrenamiento destacado' })

describe('Entrenamientos', () => {
  it('pendiente de hoy: se destaca para iniciar y no se repite en la lista', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    const t = await tarjeta()
    expect(within(t).getByText('Para hoy')).toBeInTheDocument()
    expect(within(t).getByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
    expect(within(t).getByText(/ejercicios$/)).toBeInTheDocument()
    expect(within(t).getByText(/\d+ min/)).toBeInTheDocument()
    // La foto sale de la biblioteca (tren inferior), no de un archivo suelto.
    expect(within(t).getByRole('img')).toHaveAttribute('src', expect.stringContaining('/images/training/lower-body-'))

    const lista = screen.getByRole('list', { name: 'Próximos entrenamientos' })
    expect(within(lista).queryByRole('button', { name: /Piernas/ })).not.toBeInTheDocument()
    expect(
      within(lista)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([
      'Mié 18: Torso, programa Fuerza. Programado',
      'Vie 20: Cuerpo completo, programa Fuerza. Programado',
      'Sáb 21: Movilidad activa, programa Movilidad. Programado',
    ])

    await usuario.click(within(t).getByRole('button', { name: 'Iniciar entrenamiento' }))
    expect(router.state.location.pathname).toBe(`/cliente/entrenar/${fuerza.id}/${dia(fuerza, 'Piernas').id}`)
    expect(router.state.location.search).toBe(`?fecha=${HOY}`)
  })

  it('sesión en curso: tiene prioridad y se continúa, aunque sea de otro día', async () => {
    const usuario = userEvent.setup()
    await guardarSesion(fuerza, 'Cuerpo completo', '2026-11-13')
    const { router } = montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    const t = await tarjeta()
    expect(within(t).getByText('En curso · Vie 13')).toBeInTheDocument()
    expect(within(t).getByRole('heading', { name: 'Cuerpo completo' })).toBeInTheDocument()
    // Lo de hoy sigue en la lista, resaltado para entrenar.
    expect(screen.getByRole('button', { name: 'Hoy: Piernas, programa Fuerza. Pendiente' })).toBeInTheDocument()
    await usuario.click(within(t).getByRole('button', { name: 'Continuar entrenamiento' }))
    expect(router.state.location.search).toBe('?fecha=2026-11-13')
  })

  it('con lo de hoy hecho, destaca el próximo: se consulta, pero no se inicia', async () => {
    const usuario = userEvent.setup()
    const hecha = await guardarSesion(fuerza, 'Piernas', HOY, true)
    const { router } = montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    const t = await tarjeta()
    expect(within(t).getByText('Próximo · Mié 18')).toBeInTheDocument()
    expect(within(t).queryByRole('button', { name: /Iniciar|Continuar/ })).not.toBeInTheDocument()
    // Lo de hoy aparece completado y lleva a su resumen.
    await usuario.click(screen.getByRole('button', { name: 'Hoy: Piernas, programa Fuerza. Completado' }))
    expect(router.state.location.pathname).toBe(`/cliente/resumen/${hecha.id}`)
    router.navigate(rutaEntrenamientos())
    await usuario.click(within(await tarjeta()).getByRole('button', { name: 'Ver rutina' }))
    expect(router.state.location.pathname).toBe(`/cliente/rutina/${fuerza.id}/${dia(fuerza, 'Torso').id}`)
    expect(await screen.findByRole('button', { name: 'Disponible el miércoles 18 de noviembre' })).toBeDisabled()
  })

  it('varios programas el mismo día: todos en la lista, con su programa; Mi programa deja elegir', async () => {
    const usuario = userEvent.setup()
    // Movilidad también los lunes.
    const otra = {
      ...movilidad,
      calendario: [...movilidad.calendario, { diaSemana: 1 as const, diaId: dia(movilidad, 'Movilidad activa').id }],
    }
    const { router } = montarCliente(conAsignaciones([fuerza, otra]), rutaEntrenamientos())
    const t = await tarjeta()
    expect(within(t).getByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
    expect(within(t).getByText(/^Fuerza/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hoy: Movilidad activa, programa Movilidad. Pendiente' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /Mi programa/ }))
    const hoja = await screen.findByRole('dialog', { name: 'Mis programas' })
    expect(within(hoja).getAllByRole('button', { name: /Plan actual/ })).toHaveLength(2)
    await usuario.click(within(hoja).getByRole('button', { name: /Movilidad/ }))
    expect(router.state.location.pathname).toBe(`/cliente/programa/${movilidad.id}`)
    expect(await screen.findByRole('heading', { name: 'Mi programa' })).toBeInTheDocument()
  })

  it('un solo programa: Mi programa abre directamente esa pantalla', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(conAsignaciones([fuerza]), rutaEntrenamientos())
    await tarjeta()
    await usuario.click(screen.getByRole('button', { name: /Mi programa/ }))
    expect(router.state.location.pathname).toBe(`/cliente/programa/${fuerza.id}`)
  })

  it('sin entrenamientos disponibles: sin programa, pausado o finalizado', async () => {
    const casos: [AsignacionRutina[], string][] = [
      [[], 'Todavía no tenés un programa'],
      [[{ ...fuerza, estado: 'pausada' }], 'Tu programa está pausado'],
      [[{ ...fuerza, estado: 'finalizada' }], 'Tu programa terminó'],
    ]
    for (const [asignaciones, titulo] of casos) {
      const { unmount } = montarCliente(conAsignaciones(asignaciones), rutaEntrenamientos())
      expect(await screen.findByRole('heading', { name: titulo })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Iniciar|Continuar|Ver rutina/ })).not.toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Próximos entrenamientos' })).not.toBeInTheDocument()
      unmount()
    }
  })

  it('Historial tiene su ruta y no lleva a una pantalla rota', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo({ diasFijos: true }), rutaEntrenamientos())
    await tarjeta()
    await usuario.click(screen.getByRole('button', { name: /Historial/ }))
    expect(router.state.location.pathname).toBe('/cliente/entrenamientos/historial')
    expect(await screen.findByRole('heading', { level: 1, name: 'Historial' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrenamientos' })).toBeInTheDocument()
  })
})
