import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ASIGNACIONES_DEMO } from '@/demo/datos'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { crearSesion, type SesionActiva } from '@/domain/sesion-activa'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { montarCliente } from '@/test/montar'
import { rutaResumen } from '../rutas'

const fuerza = ASIGNACIONES_DEMO[0]!
const torso = fuerza.plantilla.dias.find((d) => d.nombre === 'Torso')!

/** Torso con valores conocidos. `completar`: cuántas series de cada ejercicio quedan hechas (por nombre). */
function torso_(id: string, fecha: string, banca: number[], completar: Record<string, number> = {}): SesionActiva {
  let n = 0
  const s = crearSesion({
    id,
    clienteId: fuerza.clienteId,
    asignacionId: fuerza.id,
    diaId: torso.id,
    rutina: torso.nombre,
    programa: fuerza.plantilla.nombre,
    fecha,
    ejercicios: torso.ejercicios,
    ahora: new Date(`${fecha}T18:00:00.000Z`),
    nuevoId: () => `${id}-${++n}`,
  })
  for (const e of s.ejercicios) {
    const cargas = e.nombre === 'Press de banca' ? banca : []
    const hechas = e.nombre === 'Press de banca' ? banca.length : (completar[e.nombre] ?? e.series.length)
    e.series.forEach((x, i) => {
      if (i >= hechas) return
      Object.assign(x, {
        estado: 'completada',
        cantidad: e.nombre === 'Press de banca' ? 10 : x.cantidad,
        carga: e.nombre === 'Press de banca' ? cargas[i] : x.carga,
      })
    })
  }
  return {
    ...s,
    estado: 'completada',
    finalizadaEn: `${fecha}T18:56:24.000Z`,
    tiempoPausadoMs: 0,
  }
}

function repos(historial: SesionActiva[]) {
  const base = crearRepositoriosDemo()
  return {
    ...base,
    sesiones: { ...base.sesiones, historial: async () => historial },
  }
}

describe('Resumen del entrenamiento', () => {
  it('muestra lo registrado, el récord real y guarda cómo se sintió', async () => {
    const usuario = userEvent.setup()
    const anterior = torso_('previa', '2026-11-04', [60, 62.5, 62.5, 62.5])
    const hoy = torso_('hoy', '2026-11-11', [60, 62.5, 65, 65], {
      'Remo con mancuerna': 2,
      'Curl de bíceps': 0,
    })
    await crearAlmacenSesiones().guardar(hoy)
    montarCliente(repos([anterior]), rutaResumen('hoy'))

    // La rutina es el título; no completó todo: no dice «completado».
    expect(await screen.findByRole('heading', { level: 1, name: 'Torso' })).toBeInTheDocument()
    expect(screen.getByText('Entrenamiento guardado')).toBeInTheDocument()
    expect(screen.getByText('Registraste 15 de 19 series')).toBeInTheDocument()
    expect(screen.getByText('duración').nextSibling).toHaveTextContent('56:24')
    expect(screen.getByText('series').nextSibling).toHaveTextContent('15 de 19')
    expect(screen.getByText('volumen')).toBeInTheDocument()

    // Mejor que la vez pasada: solo banca (62,5 → 65 kg), que además es récord y abre Progreso.
    const mejor = screen.getByRole('region', { name: 'Mejor que la vez pasada' })
    expect(within(mejor).getAllByRole('listitem')).toHaveLength(1)
    const record = within(mejor).getByRole('link', { name: /Nuevo récord personal/ })
    expect(record).toHaveTextContent(/Press de banca.*\+2,5 kg/)
    expect(record).toHaveAttribute('href', expect.stringContaining('/cliente/progreso?ver=fuerza&periodo=todo&ej='))

    // Filas: banca completa con su rango real; remo incompleto; curl omitido, sin check.
    const banca = screen.getByRole('button', { name: /Press de banca/ })
    expect(banca).toHaveTextContent(/4 series · 10 rep · 60–65 kg/)
    expect(banca).toHaveTextContent('Vez pasada: +2,5 kg')
    expect(screen.getByRole('button', { name: /Elevaciones laterales/ })).toHaveTextContent('Vez pasada: igual')
    expect(within(banca).getByText('Completo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Remo con mancuerna/ })).toHaveTextContent('2 de 4')
    const curl = screen.getByRole('button', { name: /Curl de bíceps/ })
    expect(curl).toHaveTextContent('Omitido')
    expect(within(curl).queryByText('Completo')).not.toBeInTheDocument()

    // El detalle muestra cada serie con su valor real.
    await usuario.click(banca)
    const series = screen.getByRole('list', {
      name: 'Series de Press de banca',
    })
    const textos = within(series)
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    // Números en español, sin importar el idioma del navegador.
    ;[/^Serie 110 rep · 60 kg$/, /^Serie 210 rep · 62,5 kg$/, /^Serie 310 rep · 65 kg$/, /^Serie 410 rep · 65 kg$/].forEach((re, i) =>
      expect(textos[i]).toMatch(re),
    )

    await usuario.click(screen.getByRole('radio', { name: 'Moderado' }))
    expect(screen.getByRole('radio', { name: 'Moderado' })).toHaveAttribute('aria-checked', 'true')
    const guardada = (await crearAlmacenSesiones().obtener('hoy'))!
    expect(guardada.sensacion).toBe('moderado')
    expect(guardada.version).toBe(hoy.version + 1)
  })

  it('completa y sin historial previo: título de logro y sin récord inventado', async () => {
    const hoy = torso_('unica', '2026-11-11', [60, 60, 60, 60])
    montarCliente(repos([hoy]), rutaResumen('unica'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Torso' })).toBeInTheDocument()
    expect(screen.getByText('Entrenamiento completado')).toBeInTheDocument()
    expect(screen.getByText('Terminaste todas las series')).toBeInTheDocument()
    expect(screen.queryByText(/récord/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Mejor que la vez pasada' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Vez pasada/)).not.toBeInTheDocument()
  })

  it('sin volumen calculable muestra otra métrica', async () => {
    const hoy = torso_('sinpeso', '2026-11-11', [])
    for (const e of hoy.ejercicios) for (const x of e.series) x.carga = null
    hoy.ejercicios.forEach((e) => (e.conPeso = false))
    montarCliente(repos([hoy]), rutaResumen('sinpeso'))
    await screen.findByRole('heading', { level: 1, name: 'Torso' })
    expect(screen.queryByText('volumen')).not.toBeInTheDocument()
    expect(screen.getByText('repeticiones')).toBeInTheDocument()
  })

  it('una sesión que no existe', async () => {
    montarCliente(repos([]), rutaResumen('no-existe'))
    expect(await screen.findByText('No encontramos este entrenamiento')).toBeInTheDocument()
  })
})
