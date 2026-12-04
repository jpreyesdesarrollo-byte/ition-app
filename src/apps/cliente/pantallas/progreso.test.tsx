import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import { aFechaISO, sumarDias } from '@/lib/fechas'
import { montarCliente } from '@/test/montar'

const fuerza = ASIGNACIONES_DEMO[0]!
const torso = fuerza.plantilla.dias.find((d) => d.nombre === 'Torso')!
const hoy = new Date()
const haceDias = (n: number) => aFechaISO(sumarDias(hoy, -n))

/**
 * Sesión de Torso con valores conocidos: press de banca a `kg` en todas sus
 * series y 10 repeticiones; el resto de los ejercicios sin registrar.
 */
function torsoCon(fecha: string, kg: number, flexiones?: number): SesionActiva {
  let n = 0
  const s = crearSesion({
    id: `t-${fecha}`,
    clienteId: fuerza.clienteId,
    asignacionId: fuerza.id,
    diaId: torso.id,
    rutina: torso.nombre,
    programa: fuerza.plantilla.nombre,
    fecha,
    ejercicios: torso.ejercicios,
    ahora: new Date(`${fecha}T18:00:00`),
    nuevoId: () => `t-${fecha}-${++n}`,
  })
  const banca = s.ejercicios.find((e) => e.nombre === 'Press de banca')!
  banca.series.forEach((x) => Object.assign(x, { estado: 'completada', carga: kg, cantidad: 10 }))
  if (flexiones !== undefined) {
    // Remo con mancuerna: un ejercicio más, para el orden de los avances.
    const remo = s.ejercicios.find((e) => e.nombre === 'Remo con mancuerna')!
    remo.series.forEach((x) => Object.assign(x, { estado: 'completada', carga: flexiones, cantidad: 12 }))
  }
  return { ...s, estado: 'completada', finalizadaEn: `${fecha}T19:00:00.000Z` }
}

function repos(historial: SesionActiva[]) {
  const base = crearRepositoriosDemo()
  return {
    ...base,
    sesiones: {
      ...base.sesiones,
      historial: async (_c: string, desde: string, hasta: string) => historial.filter((s) => s.fecha >= desde && s.fecha <= hasta),
    },
  }
}

describe('Progreso', () => {
  it('arriba, la portada del mes: cifras, la semana, por semana y los últimos; abajo, más detalle', async () => {
    const usuario = userEvent.setup()
    const historial = [torsoCon(haceDias(40), 55), torsoCon(haceDias(1), 60), torsoCon(haceDias(0), 65)]
    const { router } = montarCliente(repos(historial), '/cliente/progreso')
    const portada = await screen.findByRole('region', { name: 'Progreso' })
    expect(within(portada).getByRole('heading', { level: 1, name: 'Progreso' })).toBeInTheDocument()
    expect(within(portada).getByText('Entrenamientos').nextElementSibling).toHaveTextContent(/^\d+$/)
    expect(within(portada).getByText('Minutos')).toBeInTheDocument()
    expect(within(portada).getByText('Semanas seguidas')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Esta semana' }).querySelectorAll('li')).toHaveLength(7)
    expect(screen.getByRole('list', { name: 'Entrenamientos por semana' }).querySelectorAll('li')).toHaveLength(8)
    const ultimos = screen.getByRole('list', { name: 'Últimos entrenamientos' })
    expect(within(ultimos).getAllByRole('link')).toHaveLength(3)
    // Más detalle conserva lo de siempre.
    expect(screen.getByRole('heading', { name: 'Más detalle' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Fuerza/ })).toBeInTheDocument()
    await usuario.click(within(ultimos).getAllByRole('link')[0]!)
    expect(router.state.location.pathname).toBe(`/cliente/resumen/t-${haceDias(0)}`)
  })


  it('fuerza: gráfica del ejercicio, variación real, indicadores y avances', async () => {
    const historial = [torsoCon(haceDias(60), 55, 20), torsoCon(haceDias(30), 60, 22), torsoCon(haceDias(10), 65, 22)]
    montarCliente(repos(historial), '/cliente/progreso')

    expect(await screen.findByRole('heading', { name: 'Evolución de fuerza' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveValue('3m')
    expect(screen.getByRole('tab', { name: /Fuerza/ })).toHaveAttribute('aria-selected', 'true')
    // Banca: 55 → 65 kg = +18,2 %; diferencia +10 kg.
    expect(screen.getByRole('combobox', { name: 'Ejercicio' })).toHaveDisplayValue('Press de banca')
    const tarjeta = screen.getByRole('region', { name: 'Evolución de fuerza' })
    expect(within(tarjeta).getByText(/18,2/)).toBeInTheDocument()
    expect(screen.getByText('+10 kg')).toBeInTheDocument()
    expect(screen.getByText('En press de banca')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    // La tabla de la gráfica tiene los tres registros.
    const tabla = screen.getByRole('table', { name: /Carga máxima en Press de banca/ })
    expect(within(tabla).getAllByRole('row')).toHaveLength(4)

    // Avances: banca +18,2 % antes que remo +10 % (20 → 22 kg).
    const avances = within(screen.getByRole('region', { name: 'Tus principales avances' })).getAllByRole('button')
    expect(avances[0]).toHaveTextContent(/Press de banca.*55 kg.*65 kg/)
    expect(avances[1]).toHaveTextContent(/Remo con mancuerna.*20 kg.*22 kg/)
  })

  it('el período cambia los cálculos', async () => {
    const usuario = userEvent.setup()
    const historial = [torsoCon(haceDias(60), 55), torsoCon(haceDias(25), 60), torsoCon(haceDias(10), 65)]
    montarCliente(repos(historial), '/cliente/progreso')
    await screen.findByRole('heading', { name: 'Evolución de fuerza' })
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), '30d')
    // En 30 días: 60 → 65 kg.
    expect(await screen.findByText('+5 kg')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Evolución de fuerza' })).getByText(/8,3/)).toBeInTheDocument()
  })

  it('tocar un avance elige ese ejercicio en la gráfica', async () => {
    const usuario = userEvent.setup()
    montarCliente(repos([torsoCon(haceDias(40), 55, 20), torsoCon(haceDias(10), 60, 22)]), '/cliente/progreso')
    await screen.findByRole('heading', { name: 'Evolución de fuerza' })
    await usuario.click(screen.getByRole('button', { name: /Remo con mancuerna/ }))
    expect(screen.getByRole('combobox', { name: 'Ejercicio' })).toHaveDisplayValue('Remo con mancuerna')
    expect(screen.getByText('En remo con mancuerna')).toBeInTheDocument()
  })

  it('con un solo registro no inventa una variación', async () => {
    montarCliente(repos([torsoCon(haceDias(5), 60)]), '/cliente/progreso')
    expect(await screen.findByText(/Con un registro más de este ejercicio/)).toBeInTheDocument()
    expect(screen.getByText('Falta otro registro')).toBeInTheDocument()
    expect(screen.queryByText(/%/, { selector: 'span.rounded-full' })).not.toBeInTheDocument()
    expect(screen.getByText('Todavía no hay mejoras para comparar en este período.')).toBeInTheDocument()
  })

  it('constancia y rendimiento', async () => {
    const usuario = userEvent.setup()
    montarCliente(repos([torsoCon(haceDias(30), 60), torsoCon(haceDias(10), 65)]), '/cliente/progreso')
    await screen.findByRole('heading', { name: 'Evolución de fuerza' })

    await usuario.click(screen.getByRole('tab', { name: /Constancia/ }))
    expect(await screen.findByRole('heading', { name: /Entrenamientos por semana/ })).toBeInTheDocument()
    expect(screen.getByText('Realizados', { selector: 'p' }).previousSibling).toHaveTextContent('2')
    expect(screen.getByRole('region', { name: 'Racha actual' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('tab', { name: /Rendimiento/ }))
    expect(await screen.findByRole('heading', { name: /Volumen por semana/ })).toBeInTheDocument()
    // Volumen: 4 series × 10 × 60 + 4 × 10 × 65 = 5.000 kg.
    expect(screen.getByText('Volumen total', { selector: 'p' }).previousSibling).toHaveTextContent(/5\.000 kg/)
    // Torso: 2.400 kg → 2.600 kg.
    expect(within(screen.getByRole('tabpanel')).getByText('Torso').closest('li')).toHaveTextContent(/2\.400 kg.*2\.600 kg/)
    await usuario.click(screen.getByRole('radio', { name: 'Repeticiones' }))
    expect(screen.getByRole('heading', { name: /Repeticiones por semana/ })).toBeInTheDocument()
  })

  it('sin entrenamientos: estado inicial, sin gráficas ni porcentajes', async () => {
    montarCliente(repos([]), '/cliente/progreso')
    expect(await screen.findByText('Tu evolución empieza con cada entrenamiento')).toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
  })

  it('sin rutinas programadas, constancia lo dice', async () => {
    montarCliente(
      { ...crearRepositoriosDemo({ sinAsignaciones: true }), sesiones: { ...crearRepositoriosDemo().sesiones, historial: async () => [] } },
      '/cliente/progreso?ver=constancia',
    )
    expect(await screen.findByText('Todavía no tenés rutinas programadas')).toBeInTheDocument()
  })
})
