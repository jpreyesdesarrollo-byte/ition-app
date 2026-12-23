import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { montarCliente } from '@/test/montar'
import { rutaDetalleRutina, rutaSuelto } from '../rutas'
import catalogoDemo from '@/demo/catalogo.json'

const fuerza = ASIGNACIONES_DEMO[0]!
const torso = fuerza.plantilla.dias.find((d) => d.nombre === 'Torso')!
const hoy = aFechaISO(new Date())
const ayer = aFechaISO(sumarDias(new Date(), -1))
const manana = aFechaISO(sumarDias(new Date(), 1))

function conSesiones(completadas: string[], enCurso: string[]) {
  const repos = crearRepositoriosDemo()
  return {
    ...repos,
    sesiones: {
      fechasCompletadas: async (_c: string, desde: string) => completadas.filter((f) => f === desde),
      fechasEnCurso: async (_c: string, desde: string) => enCurso.filter((f) => f === desde),
      historial: async () => [],
    },
  }
}

describe('Detalle de rutina', () => {
  it('muestra los ejercicios reales del día, en orden, con series y repeticiones', async () => {
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    expect(await screen.findByRole('heading', { level: 1, name: 'Torso' })).toBeInTheDocument()
    const filas = within(screen.getByRole('list', { name: 'Ejercicios' })).getAllByRole('button')
    expect(filas).toHaveLength(torso.ejercicios.length)
    const primero = [...torso.ejercicios].sort((a, b) => a.orden - b.orden)[0]!
    expect(filas[0]).toHaveTextContent(primero.ejercicio.nombre)
    expect(filas[0]).toHaveTextContent(`${primero.series} series · ${primero.repeticionesMin}–${primero.repeticionesMax} repeticiones`)
    // Con foto propia (press de banca) se muestra la suya.
    expect(within(filas[0]!).getByRole('img', { name: 'Demostración: Press de banca' })).toBeInTheDocument()
    // Los que tienen video usan un cuadro de su propio video (remo).
    expect(within(filas[1]!).getByRole('img', { name: 'Demostración: Remo con mancuerna' })).toBeInTheDocument()
    // El press militar ya tiene su video: usa su propio cuadro, no la foto de otro ejercicio.
    expect(within(filas[2]!).getByRole('img', { name: 'Demostración: Press militar' })).toBeInTheDocument()
  })

  it('el botón sigue el estado de la sesión de esa fecha, no el de la rutina', async () => {
    const { unmount } = montarCliente(conSesiones([ayer], []), rutaDetalleRutina(fuerza.id, torso.id, ayer))
    expect(await screen.findByRole('button', { name: 'Ver resumen' })).toBeInTheDocument()
    expect(screen.getByText('Completado')).toBeInTheDocument()
    unmount()

    // La misma rutina otro día sigue pendiente: completar una sesión no completa la rutina.
    const otra = montarCliente(conSesiones([ayer], []), rutaDetalleRutina(fuerza.id, torso.id, hoy))
    expect(await screen.findByRole('button', { name: 'Comenzar entrenamiento' })).toBeInTheDocument()
    otra.unmount()

    montarCliente(conSesiones([], [hoy]), rutaDetalleRutina(fuerza.id, torso.id, hoy))
    expect(await screen.findByRole('button', { name: 'Continuar entrenamiento' })).toBeInTheDocument()
  })

  it('un día que todavía no llegó se consulta, pero no se empieza', async () => {
    const { router } = montarCliente(conSesiones([], []), rutaDetalleRutina(fuerza.id, torso.id, manana))
    expect(await screen.findByRole('heading', { level: 1, name: 'Torso' })).toBeInTheDocument()
    // Los ejercicios se ven igual.
    expect(within(screen.getByRole('list', { name: 'Ejercicios' })).getAllByRole('button')).toHaveLength(torso.ejercicios.length)
    expect(screen.queryByRole('button', { name: 'Comenzar entrenamiento' })).not.toBeInTheDocument()
    const aviso = screen.getByRole('button', { name: /^Disponible el \p{L}+ \d{1,2} de \p{L}+$/u })
    expect(aviso).toBeDisabled()
    expect(router.state.location.pathname).toBe(`/cliente/rutina/${fuerza.id}/${torso.id}`)
  })

  it('sin fecha es la rutina como plantilla: comenzar, sin estado de sesión', async () => {
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id))
    expect(await screen.findByRole('button', { name: 'Comenzar entrenamiento' })).toBeInTheDocument()
    expect(screen.queryByText(/Completado|Pendiente|En curso/)).not.toBeInTheDocument()
  })

  it('comenzar abre el entrenamiento activo de esa fecha', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(conSesiones([], []), rutaDetalleRutina(fuerza.id, torso.id, hoy))
    await usuario.click(await screen.findByRole('button', { name: 'Comenzar entrenamiento' }))
    expect(router.state.location.pathname).toBe(`/cliente/entrenar/${fuerza.id}/${torso.id}`)
    expect(router.state.location.search).toBe(`?fecha=${hoy}`)
    expect(await screen.findByRole('heading', { name: 'Press de banca' })).toBeInTheDocument()
  })

  it('tocar un ejercicio muestra lo que indicó el entrenador y no lo marca como hecho', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    const filas = within(await screen.findByRole('list', { name: 'Ejercicios' })).getAllByRole('button')
    await usuario.click(filas[0]!)
    const ficha = await screen.findByRole('dialog')
    expect(within(ficha).getByText('Descanso')).toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText(/hecho|completad/i)).not.toBeInTheDocument()
  })

  it('el ejercicio a pantalla completa (D3): el video arriba, la tira del día y se pasa de uno a otro sin cerrar', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    const orden = [...torso.ejercicios].sort((a, b) => a.orden - b.orden)
    const filas = within(await screen.findByRole('list', { name: 'Ejercicios' })).getAllByRole('button')
    await usuario.click(filas[0]!)
    let vista = await screen.findByRole('dialog', { name: orden[0]!.ejercicio.nombre })
    // La tira: un botón por ejercicio del día, el de ahora marcado.
    const tira = within(vista).getByRole('list', { name: 'Ejercicios del día' })
    const botones = within(tira).getAllByRole('button')
    expect(botones).toHaveLength(orden.length)
    expect(botones[0]).toHaveAttribute('aria-current', 'true')
    expect(within(vista).getByRole('button', { name: 'Ejercicio anterior' })).toBeDisabled()
    const datos = within(vista).getByRole('list', { name: 'Datos del ejercicio' })
    expect(within(datos).getAllByRole('listitem').map((li) => li.firstChild?.textContent)).toEqual(['Series', 'Reps', 'Descanso', 'Carga'])
    expect(within(vista).getByRole('list', { name: 'Cómo se hace' })).toBeInTheDocument()
    expect(within(vista).getAllByRole('button', { name: 'Cerrar' })).toHaveLength(1)

    // Se navega con las flechas de arriba: abajo no hay otra barra de botones (15/12, Juan Pablo).
    expect(within(vista).queryByRole('button', { name: /^Siguiente: / })).not.toBeInTheDocument()
    await usuario.click(within(vista).getByRole('button', { name: 'Ejercicio siguiente' }))
    vista = await screen.findByRole('dialog', { name: orden[1]!.ejercicio.nombre })
    expect(within(within(vista).getByRole('list', { name: 'Ejercicios del día' })).getAllByRole('button')[1]).toHaveAttribute('aria-current', 'true')
    expect(within(vista).queryByRole('button', { name: /^Anterior: / })).not.toBeInTheDocument()
    await usuario.click(within(vista).getByRole('button', { name: 'Ejercicio siguiente' }))
    await screen.findByRole('dialog', { name: orden[2]!.ejercicio.nombre })
    // Con el teclado y saltando desde la tira.
    await usuario.keyboard('{ArrowLeft}')
    vista = await screen.findByRole('dialog', { name: orden[1]!.ejercicio.nombre })
    const ultimo = orden.length - 1
    await usuario.click(within(within(vista).getByRole('list', { name: 'Ejercicios del día' })).getAllByRole('button')[ultimo]!)
    vista = await screen.findByRole('dialog', { name: orden[ultimo]!.ejercicio.nombre })
    expect(within(vista).getByRole('button', { name: 'Ejercicio siguiente' })).toBeDisabled()
    expect(within(vista).queryByRole('button', { name: 'Listo' })).not.toBeInTheDocument()

    await usuario.click(within(vista).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await usuario.click(filas[0]!)
    vista = await screen.findByRole('dialog', { name: orden[0]!.ejercicio.nombre })
    await usuario.click(within(vista).getByRole('link', { name: 'Ver la ficha completa' }))
    expect(router.state.location.pathname).toMatch(/^\/cliente\/ejercicio\/.+/)
  })

  it('el video de la demostración va en bucle, sin sonido y sin los controles del celular', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    const filas = within(await screen.findByRole('list', { name: 'Ejercicios' })).getAllByRole('button')
    await usuario.click(filas[0]!)
    const vista = await screen.findByRole('dialog')
    for (const video of vista.querySelectorAll('video')) {
      expect(video).not.toHaveAttribute('controls')
      expect(video.muted).toBe(true)
      expect(video.loop).toBe(true)
    }
  })

  it('V3: arriba la rutina con «Ejercicio 1 de N» entre las flechas, y el video se puede ver a pantalla completa', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    const filas = within(await screen.findByRole('list', { name: 'Ejercicios' })).getAllByRole('button')
    await usuario.click(filas[0]!)
    const vista = await screen.findByRole('dialog')
    expect(within(vista).getByText(`Ejercicio 1 de ${torso.ejercicios.length}`)).toBeInTheDocument()
    expect(within(vista).getByText('Torso')).toBeInTheDocument()
    const video = vista.querySelector('video')
    expect(video).not.toBeNull()
    const pedir = vi.fn(() => Promise.resolve())
    video!.requestFullscreen = pedir
    await usuario.click(within(vista).getByRole('button', { name: 'Ver el video en pantalla completa' }))
    expect(pedir).toHaveBeenCalledOnce()
  })

  it('volver lleva al inicio aunque se haya entrado directo', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(crearRepositoriosDemo(), rutaDetalleRutina(fuerza.id, torso.id, manana))
    await usuario.click(await screen.findByRole('button', { name: 'Volver' }))
    expect(router.state.location.pathname).toBe('/cliente')
  })

  it('una rutina que no existe lo dice', async () => {
    montarCliente(crearRepositoriosDemo(), rutaDetalleRutina('no-existe', 'tampoco'))
    expect(await screen.findByText('No encontramos esta rutina')).toBeInTheDocument()
  })

  it('V3: sobre la foto, el nombre grande, las cifras en vidrio y los días que llevan a ese día', async () => {
    const usuario = userEvent.setup()
    montarCliente(crearRepositoriosDemo({ sinHistorial: true }), rutaDetalleRutina(fuerza.id, torso.id, hoy))
    const titulo = await screen.findByRole('heading', { level: 1, name: 'Torso' })
    const n = fuerza.plantilla.dias.indexOf(torso) + 1
    const encabezado = titulo.closest('section')!
    expect(within(encabezado).getByText(`Día ${n} de ${fuerza.plantilla.dias.length}`)).toBeInTheDocument()
    const cifras = within(encabezado).getByTestId('datos-rutina')
    expect(cifras).toHaveTextContent(/^\d+min\d+ejercicios?\d+series?$/)
    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument()
    const dias = screen.getByRole('navigation', { name: 'Días de la rutina' })
    const tarjetas = within(dias).getAllByRole('link')
    expect(tarjetas.map((p) => p.textContent)).toEqual(fuerza.plantilla.dias.map((d, i) => `Día ${i + 1}${d.nombre}`))
    expect(within(dias).getByRole('link', { name: /Torso$/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { level: 2, name: 'Ejercicios' })).toBeInTheDocument()
    await usuario.click(within(dias).getByRole('link', { name: /Piernas$/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Piernas' })).toBeInTheDocument()
  })

  describe('una rutina del club', () => {
    const suelto = (catalogoDemo as { sueltos: { id: string; nombre: string }[] }).sueltos[0]!

    it('dice qué trabaja, que tu rutina sigue y deja hacerla hoy', async () => {
      montarCliente(crearRepositoriosDemo({ sinHistorial: true }), rutaSuelto(suelto.id, hoy))
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Qué trabaja' })).toBeInTheDocument()
      expect(await screen.findByText('Queda registrada. Tu rutina sigue: la próxima vez te toca Piernas.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Hacer esta hoy' })).toBeInTheDocument()
      // Un suelto es de un solo día: sin pestañas.
      expect(screen.queryByRole('navigation', { name: 'Días de la rutina' })).not.toBeInTheDocument()
    })

    it('sin rutina no promete un próximo día', async () => {
      montarCliente(crearRepositoriosDemo({ sinRutina: true }), rutaSuelto(suelto.id, hoy))
      expect(await screen.findByRole('button', { name: 'Hacer esta hoy' })).toBeInTheDocument()
      expect(screen.queryByText(/Tu rutina sigue/)).not.toBeInTheDocument()
    })
  })
})
