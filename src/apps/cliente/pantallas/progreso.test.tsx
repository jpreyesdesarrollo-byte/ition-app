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


  it('fuerza: un ejercicio por tarjeta, el gráfico del elegido con su variación real', async () => {
    const historial = [torsoCon(haceDias(60), 55, 20), torsoCon(haceDias(30), 60, 22), torsoCon(haceDias(10), 65, 22)]
    montarCliente(repos(historial), '/cliente/progreso')

    const lista = await screen.findByRole('list', { name: 'Ejercicios' })
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveValue('3m')
    expect(screen.getByRole('tab', { name: /Fuerza/ })).toHaveAttribute('aria-selected', 'true')
    // El elegido de entrada es banca (más registros y más carga): 55 → 65 kg.
    const banca = within(lista).getByRole('button', { name: /Press de banca/ })
    expect(banca).toHaveAttribute('aria-pressed', 'true')
    expect(banca).toHaveTextContent('65 kg')
    expect(banca).toHaveTextContent('Subió 10 kg')
    expect(within(lista).getByRole('button', { name: /Remo con mancuerna/ })).toHaveTextContent('Subió 2 kg')
    // El gráfico lleva el nombre del ejercicio y el porcentaje: +18,2 %.
    const grafico = screen.getByRole('region', { name: 'Press de banca' })
    expect(within(grafico).getByText(/18,2/)).toBeInTheDocument()
    const tabla = within(grafico).getByRole('table', { name: /Carga máxima en Press de banca/ })
    expect(within(tabla).getAllByRole('row')).toHaveLength(4)
    // Lo que se fue.
    expect(screen.queryByRole('region', { name: 'Tus principales avances' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Ejercicio' })).not.toBeInTheDocument()
  })

  it('el período cambia los cálculos', async () => {
    const usuario = userEvent.setup()
    const historial = [torsoCon(haceDias(60), 55), torsoCon(haceDias(25), 60), torsoCon(haceDias(10), 65)]
    montarCliente(repos(historial), '/cliente/progreso')
    await screen.findByRole('list', { name: 'Ejercicios' })
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), '30d')
    // En 30 días: 60 → 65 kg.
    expect(await screen.findByText('Subió 5 kg')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Press de banca' })).getByText(/8,3/)).toBeInTheDocument()
  })

  it('tocar una tarjeta elige ese ejercicio y queda en la dirección', async () => {
    const usuario = userEvent.setup()
    const { router } = montarCliente(repos([torsoCon(haceDias(40), 55, 20), torsoCon(haceDias(10), 60, 22)]), '/cliente/progreso')
    const lista = await screen.findByRole('list', { name: 'Ejercicios' })
    await usuario.click(within(lista).getByRole('button', { name: /Remo con mancuerna/ }))
    expect(within(lista).getByRole('button', { name: /Remo con mancuerna/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Remo con mancuerna' })).toBeInTheDocument()
    expect(router.state.location.search).toContain('ej=')
  })

  it('récords del período: superar la mejor marca de antes; sin historia previa, no hay', async () => {
    montarCliente(repos([torsoCon(haceDias(120), 55), torsoCon(haceDias(60), 60), torsoCon(haceDias(10), 65)]), '/cliente/progreso')
    const records = await screen.findByRole('region', { name: 'Récords del período' })
    expect(within(records).getByRole('listitem')).toHaveTextContent(/Press de banca.*65 kg/)
  })

  it('sin historia antes del período no muestra récords', async () => {
    montarCliente(repos([torsoCon(haceDias(60), 60), torsoCon(haceDias(10), 65)]), '/cliente/progreso')
    await screen.findByRole('list', { name: 'Ejercicios' })
    expect(screen.queryByRole('region', { name: 'Récords del período' })).not.toBeInTheDocument()
  })

  it('con un solo registro no inventa una variación', async () => {
    montarCliente(repos([torsoCon(haceDias(5), 60)]), '/cliente/progreso')
    expect(await screen.findByText(/Con un registro más de este ejercicio/)).toBeInTheDocument()
    const banca = within(screen.getByRole('list', { name: 'Ejercicios' })).getByRole('button', { name: /Press de banca/ })
    expect(banca).toHaveTextContent('60 kg')
    expect(banca).not.toHaveTextContent(/Subió|Bajó|Igual/)
    expect(within(screen.getByRole('region', { name: 'Press de banca' })).queryByText(/%/)).not.toBeInTheDocument()
  })

  it('constancia y rendimiento', async () => {
    const usuario = userEvent.setup()
    montarCliente(repos([torsoCon(haceDias(30), 60), torsoCon(haceDias(10), 65)]), '/cliente/progreso')
    await screen.findByRole('list', { name: 'Ejercicios' })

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
