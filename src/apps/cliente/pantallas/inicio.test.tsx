import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PERFIL_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import type { Repositorios } from '@/features/repositorios'
import type { SesionActiva } from '@/domain/sesion-activa'
import { montarCliente } from '@/test/montar'

const montar = (repos: Repositorios) => montarCliente(repos)

describe('Inicio del cliente', () => {
  it('muestra el saludo, la semana completa y el programa', async () => {
    montar(crearRepositoriosDemo({ diasFijos: true }))
    expect(await screen.findByRole('heading', { name: 'Hola, Martín' })).toBeInTheDocument()
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    expect(within(semana).getAllByRole('button')).toHaveLength(7)
    const programa = screen.getByRole('region', { name: 'Mi programa' })
    expect(within(programa).getByText('2 rutinas')).toBeInTheDocument()
    // Filas compactas: nombre y frecuencia, sin fotos.
    expect(within(programa).getByRole('button', { name: /Fuerza.*3 días por semana/ })).toBeInTheDocument()
    expect(within(programa).getByRole('button', { name: /Movilidad.*1 día por semana/ })).toBeInTheDocument()
    expect(within(programa).queryAllByRole('img')).toHaveLength(0)
  })

  it('Mi programa abre la rutina de cada fila', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const programa = await screen.findByRole('region', { name: 'Mi programa' })
    await usuario.click(within(programa).getByRole('button', { name: /Fuerza/ }))
    // La pantalla del programa de esa rutina.
    expect(await screen.findByRole('heading', { name: 'Mi programa', level: 1 })).toBeInTheDocument()
  })

  it('cambia el día seleccionado y el botón lleva al detalle de ese entrenamiento', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const dias = within(semana).getAllByRole('button')
    // El domingo nunca tiene entrenamiento en la demo.
    await usuario.click(dias[6]!)
    expect(dias[6]).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByRole('heading', { name: 'Descanso' })).toBeInTheDocument()
    // El lunes siempre tiene «Tren inferior».
    await usuario.click(dias[0]!)
    expect(await screen.findByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
    // Tipo, duración y ejercicios en una línea.
    expect(screen.getByTestId('datos-entrenamiento')).toHaveTextContent(/^Fuerza · \d+ min · \d+ ejercicios$/)
    await usuario.click(screen.getByRole('button', { name: 'Ver rutina' }))
    // Lleva al Detalle de rutina de ese día.
    expect(await screen.findByRole('heading', { level: 1, name: 'Piernas' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Ejercicios' })).toBeInTheDocument()
  })

  it('un día que todavía no llegó solo deja ver la rutina, no empezarla', async () => {
    // Miércoles al mediodía: el viernes (Cuerpo completo) todavía no llegó.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 18, 12))
    try {
      const usuario = userEvent.setup()
      montar(crearRepositoriosDemo({ diasFijos: true }))
      const semana = await screen.findByRole('region', { name: /tu semana/i })
      await usuario.click(within(semana).getAllByRole('button')[4]!)
      expect(await screen.findByRole('heading', { name: 'Cuerpo completo' })).toBeInTheDocument()
      expect(screen.getByText('Entrenamiento del viernes')).toBeInTheDocument()
      expect(screen.getByText('Disponible el viernes 20 de noviembre')).toBeInTheDocument()
      // Otro día no ofrece «¿Hoy otra cosa?».
      expect(screen.queryByRole('region', { name: '¿Hoy otra cosa?' })).not.toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: 'Ver rutina' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Cuerpo completo' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Disponible el viernes 20 de noviembre' })).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('el botón sigue el estado real del día y el descanso no tiene botón', async () => {
    const usuario = userEvent.setup()
    const repos = crearRepositoriosDemo({ diasFijos: true })
    // Una sesión empezada el lunes de esta semana.
    montar({
      ...repos,
      sesiones: {
        fechasCompletadas: async () => [],
        fechasEnCurso: async (_c, desde) => [desde],
        historial: async () => [],
      },
    })
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const dias = within(semana).getAllByRole('button')
    await usuario.click(dias[0]!)
    expect(await screen.findByText('En curso')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver rutina' })).toBeInTheDocument()
    await usuario.click(dias[6]!)
    expect(await screen.findByRole('heading', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver rutina' })).not.toBeInTheDocument()
  })

  it('un día completado lo marca con un tilde en la semana y en el entrenamiento', async () => {
    const usuario = userEvent.setup()
    const repos = crearRepositoriosDemo({ diasFijos: true })
    montar({ ...repos, sesiones: { fechasCompletadas: async (_c, desde) => [desde], fechasEnCurso: async () => [], historial: async () => [] } })
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const lunes = within(semana).getAllByRole('button')[0]!
    expect(lunes).toHaveAccessibleName(/completado/)
    await usuario.click(lunes)
    expect(await screen.findByText('Completado')).toBeInTheDocument()
  })

  it('marca hoy aparte del día elegido y no presenta otro día como si fuera hoy', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const hoy = within(semana)
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-current') === 'date')!
    expect(hoy).toHaveAttribute('aria-pressed', 'true')
    const otro = within(semana)
      .getAllByRole('button')
      .find((b) => b !== hoy)!
    await usuario.click(otro)
    expect(otro).toHaveAttribute('aria-pressed', 'true')
    expect(hoy).toHaveAttribute('aria-pressed', 'false')
    expect(hoy).toHaveAttribute('aria-current', 'date')
    expect(screen.queryByText(/^Hoy ·/)).not.toBeInTheDocument()
  })

  it('la foto de tren inferior sigue la preferencia y no se usa en otros entrenamientos', async () => {
    const usuario = userEvent.setup()
    window.localStorage.setItem(`ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`, 'masculina')
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const dias = within(semana).getAllByRole('button')
    await usuario.click(dias[0]!) // lunes: Piernas, fuerza de tren inferior
    expect(await screen.findByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Piernas' })).getByAltText(/sentadilla con barra/i)).toHaveAttribute(
      'src',
      '/images/training/lower-body-male.webp',
    )
    await usuario.click(dias[2]!) // miércoles: Torso, no usa fotos de tren inferior
    expect(await screen.findByRole('heading', { name: 'Torso' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Torso' })).queryByAltText(/sentadilla con barra/i)).not.toBeInTheDocument()
    window.localStorage.clear()
  })

  it('sin preferencia elegida, no deduce nada: usa la predeterminada', async () => {
    const usuario = userEvent.setup()
    window.localStorage.clear()
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    await usuario.click(within(semana).getAllByRole('button')[0]!)
    const piernas = await screen.findByRole('region', { name: 'Piernas' })
    expect(within(piernas).getByAltText(/estocada/i)).toHaveAttribute('src', '/images/training/lower-body-female.webp')
  })

  it('cada categoría usa su portada en la tarjeta y en el día, según la preferencia', async () => {
    const usuario = userEvent.setup()
    window.localStorage.setItem(`ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`, 'masculina')
    montar(crearRepositoriosDemo({ diasFijos: true }))
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const dias = within(semana).getAllByRole('button')
    await usuario.click(dias[5]!) // sábado: Movilidad activa
    expect(await screen.findByRole('heading', { name: 'Movilidad activa' })).toBeInTheDocument()
    const destacado = screen.getByRole('region', { name: 'Movilidad activa' })
    expect(within(destacado).getByRole('img')).toHaveAttribute('src', '/images/training/mobility-male.webp')

    await usuario.click(dias[2]!) // miércoles: Torso, tren superior
    const torso = await screen.findByRole('region', { name: 'Torso' })
    expect(within(torso).getByRole('img')).toHaveAttribute('src', '/images/training/upper-body-male.webp')

    await usuario.click(dias[4]!) // viernes: Cuerpo completo, su portada de categoría
    const completo = await screen.findByRole('region', { name: 'Cuerpo completo' })
    expect(within(completo).getByRole('img')).toHaveAttribute('src', '/images/training/full-body-male.webp')
    window.localStorage.clear()
  })

  it('la foto del día sigue cada preferencia, con la predeterminada si falta la variante', async () => {
    const clave = `ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`
    for (const [preferencia, archivo] of [
      ['femenina', '/images/training/lower-body-female.webp'],
      ['masculina', '/images/training/lower-body-male.webp'],
      // No hay variante neutra de tren inferior: usa la predeterminada de la categoría.
      ['neutra', '/images/training/lower-body-female.webp'],
    ] as const) {
      window.localStorage.setItem(clave, preferencia)
      const usuario = userEvent.setup()
      const { unmount } = montar(crearRepositoriosDemo({ diasFijos: true }))
      const semana = await screen.findByRole('region', { name: /tu semana/i })
      await usuario.click(within(semana).getAllByRole('button')[0]!) // lunes: Piernas
      const piernas = await screen.findByRole('region', { name: 'Piernas' })
      expect(within(piernas).getByRole('img')).toHaveAttribute('src', archivo)
      unmount()
    }
    window.localStorage.clear()
  })

  it('sin rutina del profe, ofrece elegir un plan y hacer otra cosa', async () => {
    montar(crearRepositoriosDemo({ sinAsignaciones: true }))
    expect(await screen.findByRole('heading', { name: 'Todavía no tenés una rutina' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Elegí tu plan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrenar algo hoy' })).toBeInTheDocument()
  })

  it('hoy, con rutina del profe, ofrece «¿Hoy otra cosa?» y no elegir un plan', async () => {
    // Miércoles: toca Torso.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 18, 12))
    try {
      const usuario = userEvent.setup()
      montar(crearRepositoriosDemo({ diasFijos: true }))
      expect(await screen.findByText('Entrenamiento de hoy')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Torso' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Elegí tu plan' })).not.toBeInTheDocument()
      const otra = await screen.findByRole('region', { name: '¿Hoy otra cosa?' })
      await usuario.click(within(otra).getByRole('link', { name: 'Ver todo' }))
      expect(await screen.findByRole('heading', { level: 1, name: '¿Qué querés entrenar hoy?' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('con plan propio no muestra un día equivocado mientras carga el historial', async () => {
    window.localStorage.clear()
    const base = crearRepositoriosDemo({ sinRutina: true })
    await base.catalogo.elegirPlan('6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a01', 'plan-3-empuje-tiron-piernas')
    const ayer = new Date(Date.now() - 86_400_000)
    const hecha = {
      id: 'ses-1', clienteId: '6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a01', asignacionId: 'propio-plan-3-empuje-tiron-piernas',
      diaId: 'plan-3-empuje-tiron-piernas-d1', estado: 'completada', fecha: ayer.toISOString().slice(0, 10),
      finalizadaEn: ayer.toISOString(), iniciadaEn: ayer.toISOString(), actualizadaEn: ayer.toISOString(), version: 1, ejercicios: [],
    } as unknown as SesionActiva
    montar({
      ...base,
      sesiones: { ...base.sesiones, historial: () => new Promise((ok) => setTimeout(() => ok([hecha]), 300)) },
    })
    await screen.findByRole('region', { name: /tu semana/i })
    // El día 1 ya se hizo: nunca se muestra como el que toca.
    expect(screen.queryByRole('heading', { name: /^Empuje$/ })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /^Tirón$/ })).toBeInTheDocument()
    window.localStorage.clear()
  })

  it('si falla la carga, ofrece reintentar', async () => {
    const repos = crearRepositoriosDemo({ diasFijos: true })
    montar({ ...repos, asignaciones: { delCliente: () => Promise.reject(new Error('sin red')) } })
    expect(await screen.findByRole('button', { name: /reintentar/i })).toBeInTheDocument()
  })

  describe('en orden y días fijos', () => {
    afterEach(() => vi.useRealTimers())

    it('en orden: «Te sigue en tu rutina · día 1 de 3» y la semana sin «no realizado»', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 3, 12)) // jueves: lunes y miércoles pasaron sin entrenar
      montar(crearRepositoriosDemo({ sinHistorial: true }))
      expect(await screen.findByText('Te sigue en tu rutina · día 1 de 3')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
      const semana = screen.getByRole('region', { name: /tu semana/i })
      expect(within(semana).queryAllByRole('button', { name: /sin registro|no realizado/i })).toHaveLength(0)
      expect(screen.getByText('3 días · en orden')).toBeInTheDocument()
    })

    it('en orden: un día que pasó y se entrenó muestra lo que hizo, y hoy sigue el próximo', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 3, 12)) // jueves: lunes Piernas y miércoles Torso hechos
      const usuario = userEvent.setup()
      montar(crearRepositoriosDemo())
      expect(await screen.findByText('Te sigue en tu rutina · día 3 de 3')).toBeInTheDocument()
      const semana = screen.getByRole('region', { name: /tu semana/i })
      await usuario.click(within(semana).getAllByRole('button')[2]!)
      expect(await screen.findByRole('heading', { name: 'Torso' })).toBeInTheDocument()
      expect(screen.getByText('Completado')).toBeInTheDocument()
    })

    it('días fijos y hoy sin entrenamiento: dice cuándo le toca y deja hacerla hoy', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 3, 12)) // jueves
      montar(crearRepositoriosDemo({ diasFijos: true, sinHistorial: true }))
      expect(await screen.findByText('El viernes te toca Cuerpo completo')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Hacerla hoy' })).toBeInTheDocument()
    })

    it('días fijos: un día que pasó sin entrenar no queda «sin registro»', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 3, 12)) // jueves: lunes y miércoles pasaron sin entrenar
      const base = crearRepositoriosDemo({ diasFijos: true })
      montar({ ...base, sesiones: { ...base.sesiones, fechasCompletadas: async () => [], historial: async () => [] } })
      const semana = await screen.findByRole('region', { name: /tu semana/i })
      await screen.findByText('El viernes te toca Cuerpo completo')
      expect(within(semana).queryAllByRole('button', { name: /sin registro|no realizado/i })).toHaveLength(0)
    })

    it('«¿Hoy otra cosa?» lleva a Entrenar hoy con la zona elegida', async () => {
      const usuario = userEvent.setup()
      const { router } = montar(crearRepositoriosDemo({ sinHistorial: true }))
      const otra = await screen.findByRole('region', { name: '¿Hoy otra cosa?' })
      await usuario.click(within(otra).getByRole('link', { name: /^Piernas/ }))
      expect(router.state.location.pathname).toBe('/cliente/entrenar-hoy')
      expect(router.state.location.search).toContain('zonas=piernas')
    })
  })
})
