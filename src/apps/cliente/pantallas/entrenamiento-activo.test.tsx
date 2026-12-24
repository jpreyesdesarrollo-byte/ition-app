import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO, CLIENTE_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { montarCliente } from '@/test/montar'
import { rutaEntrenamientoActivo } from '../rutas'

const fuerza = ASIGNACIONES_DEMO[0]!
const torso = fuerza.plantilla.dias.find((d) => d.nombre === 'Torso')!
const hoy = aFechaISO(new Date())
const ruta = rutaEntrenamientoActivo(fuerza.id, torso.id, hoy)

const serie = (n: number) => screen.getByRole('listitem', { name: new RegExp(`^Serie ${n},`) })

async function abrir() {
  const usuario = userEvent.setup()
  const montado = montarCliente(crearRepositoriosDemo({ sinHistorial: true }), ruta)
  await screen.findByRole('heading', { name: 'Press de banca' })
  return { usuario, ...montado }
}

async function sesionGuardada() {
  const almacen = crearAlmacenSesiones()
  return (await almacen.entreFechas('6f1c0b7e-0d3a-4a51-9d6e-2b9a7f4c1a01', hoy, hoy))[0]!
}

describe('Entrenamiento activo', () => {
  it('con la dirección de un día que todavía no llegó, no abre ni guarda ninguna sesión', async () => {
    const manana = aFechaISO(sumarDias(new Date(), 1))
    montarCliente(crearRepositoriosDemo({ sinHistorial: true }), rutaEntrenamientoActivo(fuerza.id, torso.id, manana))
    expect(await screen.findByText('Todavía no está disponible')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver la rutina' })).toHaveAttribute(
      'href',
      `/cliente/rutina/${fuerza.id}/${torso.id}?fecha=${manana}`,
    )
    expect(screen.queryByRole('heading', { name: 'Press de banca' })).not.toBeInTheDocument()
    expect(await crearAlmacenSesiones().entreFechas(CLIENTE_DEMO.id, manana, manana)).toEqual([])
  })

  it('con historial, sugiere lo que se registró la última vez en ese día de rutina', async () => {
    const repos = crearRepositoriosDemo({ diasFijos: true })
    const anteriores = await repos.sesiones.historial(CLIENTE_DEMO.id, '2000-01-01', hoy)
    const ultima = anteriores.filter((s) => s.diaId === torso.id).at(-1)!
    const banca = ultima.ejercicios.find((e) => e.nombre === 'Press de banca')!.series[0]!
    montarCliente(repos, ruta)
    await screen.findByRole('heading', { name: 'Press de banca' })
    expect(within(serie(1)).getByRole('textbox', { name: /Carga/ })).toHaveValue(String(banca.carga).replace('.', ','))
    expect(within(serie(1)).getByRole('textbox', { name: /Repeticiones/ })).toHaveValue(String(banca.cantidad))
  })

  it('abre la sesión con lo que indicó el entrenador', async () => {
    await abrir()
    expect(screen.getByText('Torso · ejercicio 1 de 6')).toBeInTheDocument()
    expect(screen.getByLabelText('Ejercicio 1 de 6')).toBeInTheDocument()
    expect(screen.getByText('4 series')).toBeInTheDocument()
    expect(screen.getByText('8–12 repeticiones')).toBeInTheDocument()
    expect(serie(1)).toHaveAccessibleName('Serie 1, en curso')
    expect(serie(2)).toHaveAccessibleName('Serie 2, pendiente')
    expect(within(serie(1)).getByRole('textbox', { name: /Repeticiones/ })).toHaveValue('12')
    expect(within(serie(1)).getByRole('textbox', { name: /Carga/ })).toHaveValue('60')
    // E1: el video va en una tarjeta que se puede ver a pantalla completa.
    expect(screen.getByRole('button', { name: 'Ver el video de Press de banca en pantalla completa' })).toBeEnabled()
    // Ninguna serie aparece como hecha y no hay descanso.
    expect(screen.queryByText('Completada')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Descanso' })).not.toBeInTheDocument()
  })

  it('registra peso y repeticiones reales, inicia el descanso y prepara la siguiente', async () => {
    const { usuario } = await abrir()
    const carga = within(serie(1)).getByRole('textbox', { name: /Carga/ })
    await usuario.clear(carga)
    await usuario.type(carga, '62,5')
    await usuario.click(within(serie(1)).getByRole('button', { name: /Restar una repetición/ }))
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))

    expect(within(serie(1)).getByText('Completada')).toBeInTheDocument()
    expect(serie(2)).toHaveAccessibleName('Serie 2, en curso')
    expect(within(serie(2)).getByRole('textbox', { name: /Carga/ })).toHaveValue('62,5')
    expect(within(serie(2)).getByRole('textbox', { name: /Repeticiones/ })).toHaveValue('11')
    const descanso = screen.getByRole('region', { name: 'Descanso' })
    expect(within(descanso).getByText('Próxima: Serie 2')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Series completadas' })).toHaveAttribute('aria-valuenow', '1')

    const guardada = await sesionGuardada()
    expect(guardada.ejercicios[0]!.series[0]).toMatchObject({ estado: 'completada', cantidad: 11, carga: 62.5 })
    expect(guardada.descanso?.terminaEn).toBeTruthy()
  })

  it('la serie de ahora va abierta con la vez pasada; el botón de abajo la confirma', async () => {
    const repos = crearRepositoriosDemo({ diasFijos: true })
    montarCliente(repos, ruta)
    const usuario = userEvent.setup()
    await screen.findByRole('heading', { name: 'Press de banca' })
    expect(await within(serie(1)).findByText(/^La vez pasada: \d/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Hice la serie 1' }))
    expect(serie(1)).toHaveAccessibleName('Serie 1, completada')
    expect(screen.getByRole('button', { name: 'Hice la serie 2' })).toBeInTheDocument()
  })

  it('E1: la serie de ahora late (en curso) y las demás no', async () => {
    await abrir()
    expect(serie(1)).toHaveAttribute('data-latido')
    expect(serie(2)).not.toHaveAttribute('data-latido')
  })

  it('E1: tocar la tarjeta del video lo pide a pantalla completa', async () => {
    const { usuario } = await abrir()
    const video = document.querySelector<HTMLVideoElement>('[data-tarjeta-video] video')!
    const pedir = vi.fn(() => Promise.resolve())
    video.requestFullscreen = pedir
    await usuario.click(screen.getByRole('button', { name: 'Ver el video de Press de banca en pantalla completa' }))
    expect(pedir).toHaveBeenCalledOnce()
  })

  it('sin historial no hay vez pasada', async () => {
    await abrir()
    expect(within(serie(1)).queryByText(/La vez pasada/)).not.toBeInTheDocument()
  })

  it('una serie completada se puede corregir', async () => {
    const { usuario } = await abrir()
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
    // Cerrada, se abre para corregirla.
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Abrir serie 1' }))
    const reps = within(serie(1)).getByRole('textbox', { name: /Repeticiones/ })
    await usuario.clear(reps)
    await usuario.type(reps, '10')
    await usuario.tab()
    expect(serie(1)).toHaveAccessibleName('Serie 1, completada')
    await usuario.click(within(serie(1)).getByRole('button', { name: /Volver a dejarla pendiente/ }))
    expect(serie(1)).toHaveAccessibleName('Serie 1, en curso')
    expect((await sesionGuardada()).ejercicios[0]!.series[0]).toMatchObject({ estado: 'pendiente', cantidad: 10 })
  })

  it('el descanso cuenta contra el reloj, se ajusta, se omite y termina solo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      montarCliente(crearRepositoriosDemo({ sinHistorial: true }), ruta)
      await screen.findByRole('heading', { name: 'Press de banca' })
      await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
      const reloj = () => within(screen.getByRole('region', { name: 'Descanso' })).getByRole('timer')
      expect(reloj()).toHaveAccessibleName(/Quedan 01:30/)
      await usuario.click(screen.getByRole('button', { name: 'Sumar 15 segundos al descanso' }))
      expect(reloj()).toHaveAccessibleName(/Quedan 01:45/)
      await act(() => vi.advanceTimersByTimeAsync(45_000))
      expect(reloj()).toHaveAccessibleName(/Quedan 01:00/)
      await act(() => vi.advanceTimersByTimeAsync(61_000))
      expect(screen.queryByRole('region', { name: 'Descanso' })).not.toBeInTheDocument()

      await usuario.click(within(serie(2)).getByRole('button', { name: 'Confirmar serie 2' }))
      await usuario.click(screen.getByRole('button', { name: 'Omitir' }))
      expect(screen.queryByRole('region', { name: 'Descanso' })).not.toBeInTheDocument()
      expect(serie(3)).toHaveAccessibleName('Serie 3, en curso')
    } finally {
      vi.useRealTimers()
    }
  })

  it('en pausa no se registra nada y el descanso queda congelado', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      montarCliente(crearRepositoriosDemo({ sinHistorial: true }), ruta)
      await screen.findByRole('heading', { name: 'Press de banca' })
      await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
      await usuario.click(screen.getByRole('button', { name: 'Pausar entrenamiento' }))
      expect(screen.getByText('Entrenamiento en pausa')).toBeInTheDocument()
      expect(within(serie(2)).getByRole('button', { name: 'Confirmar serie 2' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Hice la serie 2' })).toBeDisabled()
      const reloj = () => within(screen.getByRole('region', { name: 'Descanso' })).getByRole('timer')
      const antes = reloj().getAttribute('aria-label')
      await act(() => vi.advanceTimersByTimeAsync(120_000))
      expect(reloj().getAttribute('aria-label')).toBe(antes)
      expect((await sesionGuardada()).pausada).toBe(true)

      await usuario.click(screen.getByRole('button', { name: 'Reanudar entrenamiento' }))
      expect(screen.queryByText('Entrenamiento en pausa')).not.toBeInTheDocument()
      expect(within(serie(2)).getByRole('button', { name: 'Confirmar serie 2' })).toBeEnabled()
      expect(screen.getByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('pasa de ejercicio sin completar las series pendientes y conserva lo registrado', async () => {
    const { usuario } = await abrir()
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
    await usuario.click(screen.getByRole('button', { name: /siguiente ejercicio/i }))
    expect(await screen.findByRole('heading', { name: 'Remo con mancuerna' })).toBeInTheDocument()
    expect(screen.getByLabelText('Ejercicio 2 de 6')).toBeInTheDocument()
    expect(screen.getByText('10–12 repeticiones por lado')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Ejercicios' }))
    const hoja = screen.getByRole('dialog', { name: 'Ejercicios' })
    expect(within(hoja).getByRole('button', { name: /Press de banca/ })).toHaveTextContent('1 de 4 series')
    await usuario.click(within(hoja).getByRole('button', { name: /Press de banca/ }))
    expect(await screen.findByRole('heading', { name: 'Press de banca' })).toBeInTheDocument()
    expect(within(serie(1)).getByText('Completada')).toBeInTheDocument()
    expect(within(serie(2)).queryByText('Completada')).not.toBeInTheDocument()
  })

  it('al recargar recupera la misma sesión, con lo registrado y el ejercicio actual', async () => {
    const { usuario, unmount } = await abrir()
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
    await usuario.click(screen.getByRole('button', { name: /siguiente ejercicio/i }))
    await screen.findByRole('heading', { name: 'Remo con mancuerna' })
    const id = (await sesionGuardada()).id
    unmount()

    montarCliente(crearRepositoriosDemo({ sinHistorial: true }), ruta)
    expect(await screen.findByRole('heading', { name: 'Remo con mancuerna' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Series completadas' })).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    expect((await sesionGuardada()).id).toBe(id)
  })

  it('finalizar con series pendientes pide confirmación, guarda la sesión y abre el resumen', async () => {
    const { usuario, router } = await abrir()
    await usuario.click(within(serie(1)).getByRole('button', { name: 'Confirmar serie 1' }))
    await usuario.click(screen.getByRole('button', { name: 'Opciones del entrenamiento' }))
    await usuario.click(screen.getByRole('button', { name: 'Finalizar entrenamiento' }))
    const hoja = screen.getByRole('dialog', { name: '¿Finalizar el entrenamiento?' })
    expect(within(hoja).getByText(/Quedan 18 series sin registrar/)).toBeInTheDocument()
    await usuario.click(within(hoja).getByRole('button', { name: 'Finalizar igual' }))
    const guardada = await sesionGuardada()
    // Va al resumen de esa sesión, que no dice «completado» porque quedaron series sin hacer.
    expect(await screen.findByRole('heading', { level: 1, name: 'Torso' })).toBeInTheDocument()
    expect(screen.getByText('Entrenamiento guardado')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/cliente/resumen/${guardada.id}`)
    expect(screen.getByText('Registraste 1 de 19 series')).toBeInTheDocument()
    expect(guardada.estado).toBe('completada')
    expect(guardada.finalizadaEn).toBeTruthy()
  })
})
