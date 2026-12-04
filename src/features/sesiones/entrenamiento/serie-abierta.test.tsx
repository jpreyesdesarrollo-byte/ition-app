import { render, screen } from '@testing-library/react'
import type { EjercicioSesion, SerieSesion } from '@/domain/sesion-activa'
import { SerieAbierta, textoSerie } from './serie-abierta'

const plancha = {
  ejercicioAsignadoId: 'p', ejercicioId: 'plancha', nombre: 'Plancha', claveFoto: null, medida: 'tiempo', porLado: false,
  conPeso: false, unidadCarga: 'kg', objetivo: { series: 3, repeticionesMin: 30, repeticionesMax: 30, segundos: 30 }, descansoSegundos: 30, series: [],
} as unknown as EjercicioSesion
const serie = { id: 's', numero: 1, cantidad: 30, carga: null, estado: 'pendiente', completadaEn: null } as unknown as SerieSesion

describe('la serie abierta', () => {
  it('un ejercicio por tiempo y sin peso muestra segundos y «Sin peso», sin kilos', () => {
    render(
      <ul>
        <SerieAbierta ejercicio={plancha} serie={serie} estado="en_curso" bloqueada={false} vezPasada={{ carga: null, cantidad: 25 }} alCambiar={() => {}} alConfirmar={() => {}} alDesmarcar={() => {}} />
      </ul>,
    )
    expect(screen.getByText('Sin peso')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Segundos de la serie 1' })).toHaveValue('30')
    expect(screen.queryByRole('textbox', { name: /Carga/ })).not.toBeInTheDocument()
    expect(screen.getByText('La vez pasada: 25 s')).toBeInTheDocument()
  })

  it('escribe la serie según lo que mide', () => {
    expect(textoSerie({ medida: 'repeticiones', conPeso: true, unidadCarga: 'kg', porLado: false } as never, { carga: 42.5, cantidad: 10 })).toBe('42,5 kg × 10')
    expect(textoSerie({ medida: 'repeticiones', conPeso: false, unidadCarga: 'kg', porLado: false } as never, { carga: null, cantidad: 12 })).toBe('12 rep')
  })
})
