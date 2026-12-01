import type { EjercicioAsignado } from './modelos'
import {
  aplicar,
  crearSesion,
  descansoRestanteMs,
  progreso,
  proximaPendiente,
  SesionNoDisponible,
  sesionDisponible,
  type DatosNuevaSesion,
  type SesionActiva,
} from './sesion-activa'

const t0 = new Date('2026-11-16T10:00:00.000Z')
const seg = (s: number) => new Date(t0.getTime() + s * 1000)

function ej(id: string, extra: Partial<EjercicioAsignado> = {}): EjercicioAsignado {
  return {
    id,
    ejercicio: { id: `e-${id}`, nombre: `Ejercicio ${id}` },
    orden: Number(id),
    series: 2,
    repeticionesMin: 8,
    repeticionesMax: 12,
    descansoSegundos: 90,
    cargaSugerida: 60,
    unidadCarga: 'kg',
    ...extra,
  }
}

let n = 0
function nueva(
  ejercicios: EjercicioAsignado[] = [ej('1'), ej('2')],
  sugerencias?: Map<string, { cantidad: number; carga: number | null }[]>,
): SesionActiva {
  return crearSesion({
    id: 's1',
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId: 'd1',
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha: '2026-11-16',
    ejercicios,
    ahora: t0,
    nuevoId: () => `serie-${++n}`,
    ...(sugerencias ? { sugerencias } : {}),
  })
}

describe('fecha de la sesión', () => {
  const datos = (fecha: string, ahora: Date): DatosNuevaSesion => ({
    id: 's1',
    clienteId: 'c1',
    asignacionId: 'a1',
    diaId: 'd1',
    rutina: 'Torso',
    programa: 'Fuerza',
    fecha,
    ejercicios: [ej('1')],
    ahora,
    nuevoId: () => crypto.randomUUID(),
  })
  // Mediodía local: la fecha de «hoy» no depende del huso de quien corre la prueba.
  const lunes = new Date(2026, 10, 16, 12)

  it('solo está disponible el día que corresponde o después', () => {
    expect(sesionDisponible('2026-11-16', '2026-11-16')).toBe(true)
    expect(sesionDisponible('2026-11-13', '2026-11-16')).toBe(true)
    expect(sesionDisponible('2026-11-17', '2026-11-16')).toBe(false)
    expect(sesionDisponible('2027-01-04', '2026-12-31')).toBe(false)
  })

  it('no crea una sesión de un día que todavía no llegó', () => {
    expect(() => crearSesion(datos('2026-11-17', lunes))).toThrow(SesionNoDisponible)
    expect(crearSesion(datos('2026-11-16', lunes)).fecha).toBe('2026-11-16')
    // Un día pasado se sigue pudiendo crear (por ejemplo, la demo arma su historial así).
    expect(crearSesion(datos('2026-11-10', lunes)).fecha).toBe('2026-11-10')
  })

  it('toma «hoy» del reloj local: a las 23:30 todavía es el mismo día', () => {
    const tarde = new Date(2026, 10, 16, 23, 30)
    expect(() => crearSesion(datos('2026-11-16', tarde))).not.toThrow()
    expect(() => crearSesion(datos('2026-11-17', tarde))).toThrow(SesionNoDisponible)
  })

  it('rechaza fechas que no existen', () => {
    expect(() => crearSesion(datos('2026-02-30', lunes))).toThrow(/Fecha de sesión inválida/)
    expect(() => crearSesion(datos('16/11/2026', lunes))).toThrow(/Fecha de sesión inválida/)
  })
})

describe('sesión activa', () => {
  it('copia la rutina: una sesión independiente con series pendientes y valores sugeridos', () => {
    const s = nueva()
    expect(s.estado).toBe('en_curso')
    expect(s.ejercicios).toHaveLength(2)
    expect(s.ejercicios[0]!.series.map((x) => [x.cantidad, x.carga, x.estado])).toEqual([
      [12, 60, 'pendiente'],
      [12, 60, 'pendiente'],
    ])
    expect(progreso(s)).toEqual({ completadas: 0, total: 4 })
  })

  it('usa los valores de la última sesión cuando existen', () => {
    const s = nueva(
      [ej('1')],
      new Map([
        [
          '1',
          [
            { cantidad: 10, carga: 62.5 },
            { cantidad: 9, carga: 62.5 },
          ],
        ],
      ]),
    )
    expect(s.ejercicios[0]!.series.map((x) => [x.cantidad, x.carga])).toEqual([
      [10, 62.5],
      [9, 62.5],
    ])
  })

  it('contempla ejercicios sin peso, por tiempo y por lado', () => {
    const s = nueva([ej('1', { conPeso: false, medida: 'tiempo', duracionSegundos: 40, porLado: true })])
    const e = s.ejercicios[0]!
    expect(e.medida).toBe('tiempo')
    expect(e.porLado).toBe(true)
    expect(e.series[0]!.cantidad).toBe(40)
    expect(e.series[0]!.carga).toBeNull()
    // Un ejercicio sin peso no acepta carga.
    expect(aplicar(s, { tipo: 'serie.valor', ejercicio: 0, serie: 1, campo: 'carga', valor: 20 }, t0)).toBe(s)
  })

  it('confirmar guarda lo real, completa la serie, prepara la siguiente y activa el descanso', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'serie.valor', ejercicio: 0, serie: 1, campo: 'carga', valor: 65 }, t0)
    s = aplicar(s, { tipo: 'serie.valor', ejercicio: 0, serie: 1, campo: 'cantidad', valor: 10 }, t0)
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    const [primera, segunda] = s.ejercicios[0]!.series
    expect(primera).toMatchObject({ estado: 'completada', cantidad: 10, carga: 65 })
    expect(segunda).toMatchObject({ estado: 'pendiente', cantidad: 10, carga: 65 })
    expect(progreso(s)).toEqual({ completadas: 1, total: 4 })
    expect(s.descanso?.terminaEn).toBe(seg(90).toISOString())
    expect(s.descanso?.proxima).toEqual({ ejercicioIndice: 0, serieNumero: 2 })
    expect(descansoRestanteMs(s, seg(30))).toBe(60_000)
    expect(s.version).toBeGreaterThan(1)
  })

  it('al terminar el descanso del último set de un ejercicio, pasa al siguiente', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 2 }, t0)
    expect(s.descanso?.proxima).toEqual({ ejercicioIndice: 1, serieNumero: 1 })
    expect(s.ejercicioActual).toBe(0)
    s = aplicar(s, { tipo: 'descanso.terminar' }, seg(90))
    expect(s.descanso).toBeNull()
    expect(s.ejercicioActual).toBe(1)
  })

  it('sin series pendientes no hay descanso', () => {
    let s = nueva([ej('1', { series: 1 })])
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    expect(s.descanso).toBeNull()
    expect(proximaPendiente(s, 0)).toBeNull()
  })

  it('una serie completada se puede corregir o desmarcar', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    s = aplicar(s, { tipo: 'serie.valor', ejercicio: 0, serie: 1, campo: 'carga', valor: 55 }, t0)
    expect(s.ejercicios[0]!.series[0]).toMatchObject({ estado: 'completada', carga: 55 })
    s = aplicar(s, { tipo: 'serie.desmarcar', ejercicio: 0, serie: 1 }, t0)
    expect(s.ejercicios[0]!.series[0]!.estado).toBe('pendiente')
  })

  it('la pausa congela el descanso y al reanudar sigue desde donde estaba', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    s = aplicar(s, { tipo: 'pausa.alternar' }, seg(30)) // quedan 60 s
    expect(s.pausada).toBe(true)
    expect(descansoRestanteMs(s, seg(500))).toBe(60_000)
    // En pausa no se registran series.
    expect(aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 2 }, seg(40))).toBe(s)
    s = aplicar(s, { tipo: 'pausa.alternar' }, seg(100))
    expect(s.pausada).toBe(false)
    expect(s.tiempoPausadoMs).toBe(70_000)
    expect(descansoRestanteMs(s, seg(110))).toBe(50_000)
  })

  it('el descanso se puede alargar, acortar u omitir', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)
    s = aplicar(s, { tipo: 'descanso.ajustar', segundos: 15 }, t0)
    expect(descansoRestanteMs(s, t0)).toBe(105_000)
    s = aplicar(s, { tipo: 'descanso.ajustar', segundos: -200 }, t0)
    expect(s.descanso).toBeNull()
  })

  it('navegar entre ejercicios no completa series', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'ejercicio.ir', indice: 1 }, t0)
    expect(s.ejercicioActual).toBe(1)
    expect(progreso(s).completadas).toBe(0)
  })

  it('una sesión finalizada ya no cambia', () => {
    let s = nueva()
    s = aplicar(s, { tipo: 'sesion.finalizar' }, t0)
    expect(s.estado).toBe('completada')
    expect(aplicar(s, { tipo: 'serie.confirmar', ejercicio: 0, serie: 1 }, t0)).toBe(s)
  })
})
