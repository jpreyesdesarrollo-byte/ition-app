import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PERFIL_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import type { Repositorios } from '@/features/repositorios'
import { montarCliente } from '@/test/montar'

const montar = (repos: Repositorios) => montarCliente(repos)

describe('Inicio del cliente', () => {
  it('muestra el saludo, la semana completa y el programa', async () => {
    montar(crearRepositoriosDemo())
    expect(await screen.findByRole('heading', { name: 'Hola, Martín' })).toBeInTheDocument()
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    expect(within(semana).getAllByRole('button')).toHaveLength(7)
    expect(screen.getByRole('heading', { name: 'Mi programa' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fuerza' })).toBeInTheDocument()
  })

  it('cambia el día seleccionado y el botón lleva al detalle de ese entrenamiento', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo())
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    const dias = within(semana).getAllByRole('button')
    // El domingo nunca tiene entrenamiento en la demo.
    await usuario.click(dias[6]!)
    expect(dias[6]).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByRole('heading', { name: 'Descanso' })).toBeInTheDocument()
    // El lunes siempre tiene «Tren inferior».
    await usuario.click(dias[0]!)
    expect(await screen.findByRole('heading', { name: 'Piernas' })).toBeInTheDocument()
    const accion = screen.getByRole('button', { name: /^(Comenzar|Ver resumen|Registrar)$/ })
    await usuario.click(accion)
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
      montar(crearRepositoriosDemo())
      const semana = await screen.findByRole('region', { name: /tu semana/i })
      await usuario.click(within(semana).getAllByRole('button')[4]!)
      expect(await screen.findByRole('heading', { name: 'Cuerpo completo' })).toBeInTheDocument()
      expect(screen.getByText(/^Viernes, 20 de noviembre · /)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Comenzar' })).not.toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: 'Ver rutina' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Cuerpo completo' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Disponible el viernes 20 de noviembre' })).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('el botón sigue el estado real del día y el descanso no tiene botón', async () => {
    const usuario = userEvent.setup()
    const repos = crearRepositoriosDemo()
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
    expect(await screen.findByRole('button', { name: 'Continuar' })).toBeInTheDocument()
    expect(screen.getByText('En curso')).toBeInTheDocument()
    await usuario.click(dias[6]!)
    expect(await screen.findByRole('heading', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^((Comenzar|Continuar|Registrar) entrenamiento|Ver resumen)$/ })).not.toBeInTheDocument()
  })

  it('marca hoy aparte del día elegido y no presenta otro día como si fuera hoy', async () => {
    const usuario = userEvent.setup()
    montar(crearRepositoriosDemo())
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
    montar(crearRepositoriosDemo())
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
    montar(crearRepositoriosDemo())
    const semana = await screen.findByRole('region', { name: /tu semana/i })
    await usuario.click(within(semana).getAllByRole('button')[0]!)
    const piernas = await screen.findByRole('region', { name: 'Piernas' })
    expect(within(piernas).getByAltText(/estocada/i)).toHaveAttribute('src', '/images/training/lower-body-female.webp')
  })

  it('cada categoría usa su portada en la tarjeta y en el día, según la preferencia', async () => {
    const usuario = userEvent.setup()
    window.localStorage.setItem(`ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`, 'masculina')
    montar(crearRepositoriosDemo())
    const programa = await screen.findByRole('region', { name: 'Mi programa' })
    expect(within(programa).getByAltText(/rotación torácica/i)).toHaveAttribute('src', '/images/training/mobility-male.webp')
    // Fuerza mezcla categorías: su tarjeta usa la portada del primer día (Piernas), igual que en Mi programa.
    expect(within(programa).queryByAltText('Fotografía de Fuerza')).not.toBeInTheDocument()
    expect(within(programa).getAllByRole('img')[0]).toHaveAttribute('src', '/images/training/lower-body-male.webp')

    const semana = screen.getByRole('region', { name: /tu semana/i })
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

  it('la tarjeta Fuerza sigue cada preferencia, con la predeterminada si falta la variante', async () => {
    const clave = `ition.preferencia-fotos.${PERFIL_DEMO.usuarioId}`
    for (const [preferencia, archivo] of [
      ['femenina', '/images/training/lower-body-female.webp'],
      ['masculina', '/images/training/lower-body-male.webp'],
      // No hay variante neutra de tren inferior: usa la predeterminada de la categoría.
      ['neutra', '/images/training/lower-body-female.webp'],
    ] as const) {
      window.localStorage.setItem(clave, preferencia)
      const { unmount } = montar(crearRepositoriosDemo())
      const programa = await screen.findByRole('region', { name: 'Mi programa' })
      expect(within(programa).getAllByRole('img')[0]).toHaveAttribute('src', archivo)
      unmount()
    }
    window.localStorage.clear()
  })

  it('sin rutina del profe, ofrece elegir un plan y hacer otra cosa', async () => {
    montar(crearRepositoriosDemo({ sinAsignaciones: true }))
    expect(await screen.findByRole('heading', { name: 'Todavía no tenés una rutina' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Elegí tu plan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '¿Hoy querés hacer otra cosa?' })).toBeInTheDocument()
  })

  it('con rutina del profe no ofrece elegir un plan, pero sí hacer otra cosa', async () => {
    montar(crearRepositoriosDemo())
    expect(await screen.findByRole('link', { name: '¿Hoy querés hacer otra cosa?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Elegí tu plan' })).not.toBeInTheDocument()
  })

  it('si falla la carga, ofrece reintentar', async () => {
    const repos = crearRepositoriosDemo()
    montar({ ...repos, asignaciones: { delCliente: () => Promise.reject(new Error('sin red')) } })
    expect(await screen.findByRole('button', { name: /reintentar/i })).toBeInTheDocument()
  })
})
