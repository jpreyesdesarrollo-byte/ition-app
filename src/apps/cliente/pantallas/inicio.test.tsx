import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CLIENTE_DEMO, PERFIL_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import type { Repositorios } from '@/features/repositorios'
import type { SesionActiva } from '@/domain/sesion-activa'
import { montarCliente } from '@/test/montar'

const montar = (repos: Repositorios) => montarCliente(repos)
const portada = (nombre: string | RegExp) => screen.findByRole('region', { name: nombre })

describe('Inicio del cliente', () => {
  afterEach(() => {
    vi.useRealTimers()
    window.localStorage.clear()
  })

  const elDia = (d: Date) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(d)
  }

  it('F2: el mes y la cuota arriba, la semana en pastillas, lo de hoy en una foto, otra cosa, el progreso y el último', async () => {
    elDia(new Date(2026, 11, 3, 12)) // jueves: lunes Piernas y miércoles Torso hechos
    montar(crearRepositoriosDemo())
    expect(await screen.findByRole('heading', { level: 1, name: 'Diciembre' })).toBeInTheDocument()
    expect(screen.getByText('Hola, Martín')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Cuota al día · quedan \d+ días$/ })).toHaveAttribute('href', '/cliente/perfil')
    // La semana en pastillas: lunes y miércoles con su rutina, hoy jueves marcado.
    const dias = within(screen.getByRole('list', { name: 'Esta semana' })).getAllByRole('listitem')
    expect(dias).toHaveLength(7)
    expect(dias[0]).toHaveTextContent(/entrenaste tu rutina/)
    expect(dias[1]).not.toHaveTextContent(/entrenaste|otra cosa/)
    expect(dias[2]).toHaveTextContent(/entrenaste tu rutina/)
    expect(dias[3]).toHaveAttribute('aria-current', 'date')
    // Lo de hoy, en la foto.
    const hoy = await portada('Cuerpo completo')
    // S6: el profe va en la pastilla de lo de hoy.
    expect(within(hoy).getByText('Rutina de Diego · día 3 de 3')).toBeInTheDocument()
    expect(within(hoy).getByTestId('datos-portada')).toHaveTextContent(/^Fuerza · \d+ min · \d+ ejercicios$/)
    expect(within(hoy).getByRole('button', { name: 'Empezar' })).toBeInTheDocument()
    expect(within(hoy).getByRole('button', { name: 'Ver rutina' })).toBeInTheDocument()
    // S6: «¿Hoy otra cosa?» en la franja azul, que lleva a elegir el de hoy.
    expect(screen.getByRole('link', { name: /^¿Hoy otra cosa\?/ })).toHaveAttribute('href', '/cliente/entrenar-hoy')
    expect(screen.queryByText(/¿Tenés profe\?/)).not.toBeInTheDocument()
    // Tu progreso: las cifras en una hoja y el último entrenamiento en una foto.
    const progreso = screen.getByRole('region', { name: 'Tu progreso' })
    expect(within(progreso).getByRole('link', { name: /^Esta semana\s*2\s*\/\s*3/ })).toHaveAttribute('href', '/cliente/progreso')
    expect(within(progreso).getByRole('link', { name: /^Semanas seguidas/ })).toHaveAttribute('href', '/cliente/progreso')
    expect(within(progreso).getByRole('link', { name: /^Tu último entrenamiento.*Torso/ }).getAttribute('href')).toMatch(/^\/cliente\/resumen\//)
    // Mi programa queda al final.
    expect(within(screen.getByRole('region', { name: 'Mi programa' })).getByText('2 rutinas')).toBeInTheDocument()
  })

  it('«Empezar» abre el entrenamiento del día que toca', async () => {
    elDia(new Date(2026, 11, 3, 12))
    const usuario = userEvent.setup()
    const { router } = montar(crearRepositoriosDemo({ sinHistorial: true }))
    const hoy = await portada('Piernas')
    await usuario.click(within(hoy).getByRole('button', { name: 'Empezar' }))
    expect(router.state.location.pathname).toMatch(/^\/cliente\/entrenar\//)
  })

  it('«Ver rutina» abre el detalle del día que toca', async () => {
    elDia(new Date(2026, 11, 3, 12))
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ sinHistorial: true }))
    const hoy = await portada('Piernas')
    await usuario.click(within(hoy).getByRole('button', { name: 'Ver rutina' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Piernas' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Ejercicios' })).toBeInTheDocument()
  })

  it('Mi programa abre la rutina de cada fila', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const programa = await screen.findByRole('region', { name: 'Mi programa' })
    await usuario.click(within(programa).getByRole('button', { name: /Fuerza/ }))
    expect(await screen.findByRole('heading', { name: 'Mi programa', level: 1 })).toBeInTheDocument()
  })

  it('sin historial no hay foto del último entrenamiento', async () => {
    montar(crearRepositoriosDemo({ sinHistorial: true }))
    const progreso = await screen.findByRole('region', { name: 'Tu progreso' })
    expect(within(progreso).queryByRole('link', { name: /^Tu último entrenamiento/ })).not.toBeInTheDocument()
  })

  it('días fijos y hoy le toca: la rutina del profe', async () => {
    elDia(new Date(2026, 10, 18, 12)) // miércoles: Torso
    montar(crearRepositoriosDemo({ diasFijos: true, sinHistorial: true }))
    const hoy = await portada('Torso')
    expect(within(hoy).getByText(/^Rutina de Diego · día \d de 3$/)).toBeInTheDocument()
  })

  it('días fijos y hoy no le toca: descanso, cuándo es el próximo y hacerla hoy', async () => {
    elDia(new Date(2026, 11, 3, 12)) // jueves
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ diasFijos: true, sinHistorial: true }))
    const hoy = await portada('Descanso')
    expect(within(hoy).getByText('Hoy no te toca')).toBeInTheDocument()
    expect(within(hoy).getByText('El próximo es Cuerpo completo, el viernes.')).toBeInTheDocument()
    expect(within(hoy).getByRole('button', { name: 'Hacer algo suave' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Hacerla hoy' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Cuerpo completo' })).toBeInTheDocument()
  })

  it('un entrenamiento empezado hoy ocupa la foto: por dónde va y seguirlo', async () => {
    const base = crearRepositoriosDemo({ sinHistorial: true })
    const hoyISO = new Date().toLocaleDateString('sv-SE')
    const asignacion = (await base.asignaciones.delCliente(CLIENTE_DEMO.id))[0]!
    const dia = asignacion.plantilla.dias[0]!
    const empezada = {
      id: 'ses-curso', clienteId: CLIENTE_DEMO.id, asignacionId: asignacion.id, diaId: dia.id, rutina: dia.nombre, programa: asignacion.plantilla.nombre,
      fecha: hoyISO, estado: 'en_curso', ejercicioActual: 1, iniciadaEn: new Date().toISOString(), actualizadaEn: new Date().toISOString(),
      finalizadaEn: null, tiempoPausadoMs: 0, version: 1,
      ejercicios: dia.ejercicios.map((e, i) => ({ ejercicioAsignadoId: e.id, nombre: e.ejercicio.nombre, series: [{ estado: i === 0 ? 'completada' : 'pendiente' }] })),
    } as unknown as SesionActiva
    montar({ ...base, sesionesLocales: { ...base.sesionesLocales, entreFechas: async () => [empezada] } })
    const hoy = await portada(dia.nombre)
    expect(within(hoy).getByText(/^Empezaste a las \d\d:\d\d$/)).toBeInTheDocument()
    expect(within(hoy).getByText(new RegExp(`^Vas por el ejercicio 2 de ${dia.ejercicios.length}`))).toBeInTheDocument()
    expect(within(hoy).getByRole('progressbar')).toBeInTheDocument()
    expect(within(hoy).getByRole('button', { name: 'Seguir entrenamiento' })).toBeInTheDocument()
    // Mientras entrena no se le ofrece otra cosa.
    expect(screen.queryByRole('link', { name: /^¿Hoy otra cosa\?/ })).not.toBeInTheDocument()
  })

  it('sin rutina (S4): armar la semana, elegir el de hoy, el profe y «Mientras tanto»', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ sinAsignaciones: true }))
    const hoy = await portada('Armemos tu semana')
    expect(within(hoy).getByText('Todavía no tenés plan')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Elegí tu entrenamiento de hoy/ })).toHaveAttribute('href', '/cliente/entrenar-hoy')
    expect(screen.getByText('¿Tenés profe?')).toBeInTheDocument()
    const mientras = screen.getByRole('region', { name: 'Mientras tanto' })
    expect(within(mientras).getByRole('link', { name: /^Entrenar algo hoy/ })).toHaveAttribute('href', '/cliente/entrenar-hoy')
    expect(within(mientras).getByRole('link', { name: /^Cortas, de 15 min/ })).toHaveAttribute('href', '/cliente/entrenamientos')
    expect(screen.getByRole('link', { name: /^Esta semana\s*0\s*entrenamientos/ })).toBeInTheDocument()
    await usuario.click(within(hoy).getByRole('button', { name: 'Elegir mi plan' }))
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('con plan propio no muestra un día equivocado mientras carga el historial', async () => {
    const base = crearRepositoriosDemo({ sinRutina: true })
    await base.catalogo.elegirPlan(CLIENTE_DEMO.id, 'plan-3-empuje-tiron-piernas')
    const ayer = new Date(Date.now() - 86_400_000)
    const hecha = {
      id: 'ses-1', clienteId: CLIENTE_DEMO.id, asignacionId: 'propio-plan-3-empuje-tiron-piernas',
      diaId: 'plan-3-empuje-tiron-piernas-d1', estado: 'completada', fecha: ayer.toLocaleDateString('sv-SE'),
      finalizadaEn: ayer.toISOString(), iniciadaEn: ayer.toISOString(), actualizadaEn: ayer.toISOString(), version: 1, ejercicios: [],
    } as unknown as SesionActiva
    montar({ ...base, sesiones: { ...base.sesiones, historial: () => new Promise((ok) => setTimeout(() => ok([hecha]), 300)) } })
    // El día 1 ya se hizo: nunca se muestra como el que toca.
    const hoy = await portada(/^Tirón$/)
    expect(screen.queryByRole('heading', { name: /^Empuje$/ })).not.toBeInTheDocument()
    expect(within(hoy).getByText('Tu plan · día 2 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar de plan' })).toBeInTheDocument()
  })

  it('mientras carga muestra la forma de la pantalla: la semana, la portada y la franja', async () => {
    const base = crearRepositoriosDemo()
    montar({ ...base, sesiones: { ...base.sesiones, historial: () => new Promise(() => {}) } })
    const carga = (await screen.findByText('Cargando tu semana')).closest('[role="status"]')!
    expect(carga.querySelector('[data-esqueleto="portada"]')).toBeInTheDocument()
    expect(carga.querySelector('[data-esqueleto="semana"]')).toBeInTheDocument()
  })

  it('la foto de la portada sigue la preferencia de fotos', async () => {
    elDia(new Date(2026, 11, 3, 12))
    window.localStorage.setItem(`ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`, 'masculina')
    montar(crearRepositoriosDemo({ sinHistorial: true })) // toca Piernas: tren inferior
    const hoy = await portada('Piernas')
    const fotos = hoy.querySelectorAll('img')
    expect([...fotos].map((f) => f.getAttribute('src'))).toContain('/images/training/lower-body-male.webp')
  })

  it('si falla la carga, ofrece reintentar', async () => {
    const repos = crearRepositoriosDemo({ diasFijos: true })
    montar({ ...repos, asignaciones: { delCliente: () => Promise.reject(new Error('sin red')) } })
    expect(await screen.findByRole('button', { name: /reintentar/i })).toBeInTheDocument()
  })

  it('«¿Hoy otra cosa?» lleva a Entrenar hoy', async () => {
    const usuario = userEvent.setup()
    const { router } = montar(crearRepositoriosDemo({ sinHistorial: true }))
    await usuario.click(await screen.findByRole('link', { name: /^¿Hoy otra cosa\?/ }))
    expect(router.state.location.pathname).toBe('/cliente/entrenar-hoy')
  })

})
