import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { lunesDe } from '@/domain/semana'
import { crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { montarCliente } from '@/test/montar'
import { rutaPrograma } from '../rutas'

const fuerza = { ...ASIGNACIONES_DEMO[0]!, seguimiento: 'dias_fijos' as const } // esta prueba es de días fijos
const movilidad = ASIGNACIONES_DEMO[1]!
const dia = (nombre: string) => [...fuerza.plantilla.dias, ...movilidad.plantilla.dias].find((d) => d.nombre === nombre)!
const lunesPasado = sumarDias(lunesDe(new Date()), -7)
const de = (n: number) => aFechaISO(sumarDias(lunesPasado, n)) // 0 = lunes de la semana pasada

function sesion(asignacionId: string, nombreDia: string, fecha: string, estado: SesionActiva['estado'] = 'completada'): SesionActiva {
  const d = dia(nombreDia)
  const s = crearSesion({
    id: `s-${nombreDia}-${fecha}`,
    clienteId: fuerza.clienteId,
    asignacionId,
    diaId: d.id,
    rutina: d.nombre,
    programa: 'x',
    fecha,
    ejercicios: d.ejercicios,
    ahora: new Date(`${fecha}T18:00:00`),
    nuevoId: () => crypto.randomUUID(),
  })
  return estado === 'completada' ? { ...s, estado, finalizadaEn: `${fecha}T19:00:00.000Z` } : s
}

function repos(historial: SesionActiva[]) {
  const base = crearRepositoriosDemo({ diasFijos: true })
  return { ...base, sesiones: { ...base.sesiones, historial: async () => historial } }
}

const fila = (texto: RegExp) => screen.getByRole('listitem', { name: texto })

describe('Mi programa', () => {
  it('semana pasada: completado, en curso, no realizado, reprogramado, descanso y otro programa', async () => {
    const usuario = userEvent.setup()
    // Lunes: Piernas hecho. Miércoles: Torso empezado y sin terminar. Viernes: Cuerpo completo hecho el sábado.
    const historial = [sesion(fuerza.id, 'Piernas', de(0)), sesion(fuerza.id, 'Cuerpo completo', de(5))]
    await crearAlmacenSesiones().guardar(sesion(fuerza.id, 'Torso', de(2), 'en_curso'))
    const { router } = montarCliente(repos(historial), rutaPrograma(fuerza.id))

    expect(await screen.findByRole('heading', { name: 'Mi programa' })).toBeInTheDocument()
    expect(screen.getByText('Plan actual · Sin fecha de fin')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Semana' })).toHaveAttribute('aria-selected', 'true')
    await usuario.click(screen.getByRole('button', { name: 'Semana anterior' }))

    const dias = within(screen.getByRole('list', { name: 'Días de la semana' })).getAllByRole('listitem')
    expect(dias).toHaveLength(7)
    expect(within(dias[0]!).getByText('Completado')).toBeInTheDocument()
    expect(dias[2]).toHaveTextContent('En curso')
    expect(dias[4]).toHaveTextContent(/Cuerpo completo.*Hecho el sáb/)
    expect(dias[1]).toHaveTextContent('Descanso')
    expect(within(dias[1]!).queryByRole('button')).not.toBeInTheDocument()
    // Sábado: el día de Movilidad no aparece como descanso.
    expect(dias[5]).toHaveTextContent(/Movilidad activa.*Programa Movilidad/)

    // Completado abre el resumen; en curso, el detalle de la rutina en esa fecha.
    await usuario.click(within(dias[0]!).getByRole('button'))
    expect(router.state.location.pathname).toBe(`/cliente/resumen/s-Piernas-${de(0)}`)
    router.navigate(-1)
    await usuario.click(within(await screen.findByRole('listitem', { name: /Torso/ })).getByRole('button'))
    expect(router.state.location.pathname).toBe(`/cliente/rutina/${fuerza.id}/${dia('Torso').id}`)
    expect(router.state.location.search).toBe(`?fecha=${de(2)}`)
  })

  it('un entrenamiento que pasó sin registrarse queda como no realizado, nunca como completado', async () => {
    const usuario = userEvent.setup()
    montarCliente(repos([]), rutaPrograma(fuerza.id))
    await screen.findByRole('heading', { name: 'Mi programa' })
    await usuario.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(fila(/Piernas/)).toHaveTextContent('No realizado')
    expect(screen.queryByText('Completado')).not.toBeInTheDocument()
  })

  it('programa con duración: avance real y límites de navegación', async () => {
    const usuario = userEvent.setup()
    // Movilidad: 8 semanas desde un lunes, los sábados (los dos primeros, hechos).
    const sabado = (n: number) => aFechaISO(sumarDias(new Date(`${movilidad.fechaInicio}T12:00:00`), 5 + 7 * n))
    const historial = [sesion(movilidad.id, 'Movilidad activa', sabado(0)), sesion(movilidad.id, 'Movilidad activa', sabado(1))]
    montarCliente(repos(historial), `${rutaPrograma(movilidad.id)}?semana=2026-01-01`)
    expect(await screen.findByText(/· 8 semanas$/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Avance del programa' })).toHaveAttribute('aria-valuetext', '2 de 8 sesiones')
    // Pedir una semana anterior al inicio lleva a la primera.
    expect(screen.getByText('Semana 1 de 8')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana anterior' })).toBeDisabled()
    for (let i = 0; i < 7; i++) await usuario.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(screen.getByText(/Semana 8 de 8/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana siguiente' })).toBeDisabled()
  })

  it('detalle: solo lo que cargó el entrenador, y conserva la semana elegida', async () => {
    const usuario = userEvent.setup()
    montarCliente(repos([]), rutaPrograma(fuerza.id))
    await screen.findByRole('heading', { name: 'Mi programa' })
    await usuario.click(screen.getByRole('button', { name: 'Semana anterior' }))
    const semana = screen.getByText(/ – /).textContent
    await usuario.click(screen.getByRole('tab', { name: 'Detalle' }))
    expect(screen.getByRole('region', { name: 'Objetivo' })).toHaveTextContent('Ganar fuerza y sostener tres entrenamientos por semana.')
    expect(screen.getByRole('region', { name: 'Duración' })).toHaveTextContent('Sin fecha de fin')
    expect(screen.getByRole('region', { name: 'Distribución semanal' })).toHaveTextContent(/Piernas.*Torso.*Cuerpo completo/)
    expect(screen.getByRole('region', { name: 'Indicaciones de tu entrenador' })).toHaveTextContent(/Piernas: Bajá controlado/)
    expect(screen.getAllByRole('button', { name: /ejercicios/ })).toHaveLength(3)
    await usuario.click(screen.getByRole('tab', { name: 'Semana' }))
    expect(screen.getByText(/ – /).textContent).toBe(semana)
  })

  it('un programa que no existe', async () => {
    montarCliente(repos([]), rutaPrograma('no-existe'))
    expect(await screen.findByText('No encontramos este programa')).toBeInTheDocument()
  })

  describe('en orden', () => {
    it('muestra los días en secuencia: lo hecho, el que sigue y lo que falta', async () => {
      const base = crearRepositoriosDemo()
      montarCliente({ ...base, sesiones: { ...base.sesiones, historial: async () => [sesion(fuerza.id, 'Piernas', de(2))] } }, rutaPrograma(fuerza.id))
      const lista = await screen.findByRole('list', { name: 'Días en orden' })
      const filas = within(lista).getAllByRole('listitem')
      expect(filas).toHaveLength(3)
      expect(filas[0]).toHaveTextContent(/Piernas.*Hecho/)
      expect(filas[1]).toHaveTextContent(/Torso.*Sigue/)
      expect(filas[2]).not.toHaveTextContent(/Hecho|Sigue/)
      expect(screen.getByText('En orden, cuando vengas')).toBeInTheDocument()
      expect(screen.queryByRole('list', { name: 'Días de la semana' })).not.toBeInTheDocument()
    })
  })
})
