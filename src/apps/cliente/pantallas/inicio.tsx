import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { useSesion } from '@/core/auth/contexto'
import { useRepositorios } from '@/features/repositorios'
import { EstadoCarga, EstadoError, EstadoVacio } from '@/core/ui/estados'
import { cantidadEjercicios, estimarDuracionMinutos } from '@/domain/entrenamiento'
import type { AsignacionRutina, CategoriaEntrenamiento, Id } from '@/domain/modelos'
import { lunesDe } from '@/domain/semana'
import { programasEnCurso } from '@/domain/vigencia'
import { useAsignacionesDelCliente } from '@/features/asignaciones/usar-asignaciones'
import { HoyOtraCosa } from '@/features/biblioteca/hoy-otra-cosa'
import { useClienteDelPerfil } from '@/features/clientes/usar-cliente'
import { SeccionSesionesHibridas } from '@/features/hibrido/lista-alumno'
import { AvisoCuota, Cifras, SemanaCorta } from '@/features/inicio/cifras'
import { cifrasDeInicio, heroDeInicio, type HeroInicio } from '@/features/inicio/hero'
import { Portada, type DatosPortada } from '@/features/inicio/portada'
import { MiPrograma } from '@/features/rutinas/mi-programa'
import { FilaAccion, tipoDeEntrenamiento } from '@/features/sesiones/entrenamiento-del-dia'
import { ETIQUETA_SENSACION } from '@/features/sesiones/resumen/componentes'
import { useHistorial } from '@/features/sesiones/usar-historial'
import { cuotaDemo } from '@/demo/socio'
import { escenarioDemo } from '@/demo/escenario'
import { aFechaISO, desdeFechaISO, fechaLarga, nombreDia, type FechaISO } from '@/lib/fechas'
import { iniciales, primerNombre } from '@/lib/saludo'
import {
  rutaDetalleRutina,
  rutaElegirPlan,
  rutaEntrenamientoActivo,
  rutaEntrenarHoy,
  rutaPrograma,
  rutaResumen,
  rutaSesionHibrida,
} from '../rutas'

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false })

/** Lo de hoy, empezado o terminado (lo guarda el dispositivo mientras se entrena). */
function useSesionesDeHoy(clienteId: Id | undefined, hoyISO: FechaISO) {
  const { sesionesLocales } = useRepositorios()
  return useQuery({
    queryKey: ['sesiones', 'de-hoy', clienteId ?? '', hoyISO],
    queryFn: () => sesionesLocales.entreFechas(clienteId as Id, hoyISO, hoyISO),
    enabled: !!clienteId,
  })
}

/**
 * Inicio del socio (lienzo «Inicio 1 · todos los casos»): la foto con una sola
 * cosa para hoy, «¿Hoy otra cosa?», tres cifras, la semana y Mi programa.
 */
export default function InicioCliente() {
  const { sesion } = useSesion()
  const navegar = useNavigate()
  const [hoy] = React.useState(() => new Date())
  const hoyISO = aFechaISO(hoy)

  const cliente = useClienteDelPerfil(sesion?.usuarioId ?? '')
  const clienteId = cliente.data?.id
  const asignaciones = useAsignacionesDelCliente(clienteId)
  const historial = useHistorial(clienteId)
  const deHoy = useSesionesDeHoy(clienteId, hoyISO)

  const nombre = cliente.data?.nombre ?? sesion?.nombre ?? ''
  const listo = asignaciones.data && historial.data && deHoy.data
  const hero = React.useMemo(
    () => (listo ? heroDeInicio({ asignaciones: asignaciones.data!, historial: historial.data!, deHoy: deHoy.data!, hoy }) : null),
    [listo, asignaciones.data, historial.data, deHoy.data, hoy],
  )
  const sesionesSemana = React.useMemo(() => {
    const todas = new Map((historial.data ?? []).map((s) => [s.id, s]))
    for (const s of deHoy.data ?? []) todas.set(s.id, s)
    return [...todas.values()]
  }, [historial.data, deHoy.data])
  const cifras = listo ? cifrasDeInicio({ asignaciones: asignaciones.data!, historial: sesionesSemana, hoy }) : null
  const cuota = sesion?.demo ? cuotaDemo(hoy, escenarioDemo() === 'cuota-vencida') : null

  const programas = programasEnCurso(asignaciones.data ?? [], hoyISO).filter((a) => a.origen !== 'suelto')
  const conProfe = (asignaciones.data ?? []).some((a) => a.origen !== 'socio' && a.origen !== 'suelto')

  const cargando = cliente.isPending || (!!clienteId && (asignaciones.isPending || historial.isPending || deHoy.isPending))
  const error = cliente.isError || asignaciones.isError || historial.isError || deHoy.isError
  const reintentar = () => {
    void cliente.refetch()
    void asignaciones.refetch()
    void historial.refetch()
    void deHoy.refetch()
  }

  if (error) return <EstadoError alReintentar={reintentar} />
  if (cliente.isSuccess && !cliente.data) {
    return <EstadoVacio titulo="Tu cuenta todavía no está vinculada" texto="Pedile a tu entrenador que te sume como cliente." />
  }
  if (cargando || !hero || !cifras) return <EstadoCarga etiqueta="Cargando tu semana" />

  const contenido = textosDeHero(hero, asignaciones.data ?? [], hoyISO, navegar)

  return (
    <div className="space-y-5">
      <Portada
        fecha={fechaLarga(hoy)}
        nombre={primerNombre(nombre)}
        iniciales={iniciales(nombre)}
        foto={sesion?.foto ?? null}
        datos={contenido.portada}
      />

      {hero.tipo !== 'curso' && <HoyOtraCosa aZona={(z) => rutaEntrenarHoy({ zonas: [z] })} aTodo={rutaEntrenarHoy()} />}

      <Cifras estaSemana={cifras.estaSemana} seguidas={cifras.seguidas} cuota={cuota} hoyISO={hoyISO} />
      {cuota && cuota < hoyISO && <AvisoCuota vence={cuota} />}

      <SemanaCorta lunes={lunesDe(hoy)} hoyISO={hoyISO} sesiones={sesionesSemana} />

      {contenido.fila && <FilaAccion texto={contenido.fila.texto} alTocar={contenido.fila.alTocar} />}
      {contenido.nota && <p className="text-[14px] text-tinta-suave">{contenido.nota}</p>}

      {conProfe && (
        <SeccionSesionesHibridas
          clienteId={clienteId}
          hoy={hoyISO}
          fecha={hoyISO}
          titulo="Sesión híbrida del día"
          alAbrir={(s) => navegar(rutaSesionHibrida(s.asignacion.id))}
        />
      )}
      {programas.length > 0 && <MiPrograma asignaciones={programas} alAbrir={(a) => navegar(rutaPrograma(a.id))} />}
    </div>
  )
}

type Fila = { texto: string; alTocar: () => void } | null

/** Lo que dice la foto, la fila de abajo y la nota, para cada caso del lienzo. */
export function textosDeHero(
  hero: HeroInicio,
  asignaciones: readonly AsignacionRutina[],
  hoyISO: FechaISO,
  navegar: (ruta: string) => void,
): { portada: DatosPortada; fila: Fila; nota: string | null } {
  const diaDe = (asignacionId: Id, diaId: Id) => {
    const a = asignaciones.find((x) => x.id === asignacionId)
    const d = a?.plantilla.dias.find((x) => x.id === diaId)
    return { categoria: d?.categoria ?? 'fuerza-cuerpo-completo', foto: a?.plantilla.foto ?? null }
  }
  const sueltoFoto = { categoria: 'fuerza-cuerpo-completo' as CategoriaEntrenamiento, foto: null }

  switch (hero.tipo) {
    case 'curso': {
      const f = hero.sesion.asignacionId.startsWith('suelto:') ? sueltoFoto : diaDe(hero.sesion.asignacionId, hero.sesion.diaId)
      return {
        portada: {
          antetitulo: `Empezaste a las ${hora(hero.sesion.iniciadaEn)}`,
          titulo: hero.sesion.rutina,
          subtitulo: `Vas por el ejercicio ${hero.ejercicio} de ${hero.total}${hero.nombreEjercicio ? ` · ${hero.nombreEjercicio}` : ''}`,
          avance: hero.avance,
          boton: {
            texto: 'Seguir entrenamiento',
            alTocar: () => navegar(rutaEntrenamientoActivo(hero.sesion.asignacionId, hero.sesion.diaId, hero.sesion.fecha)),
          },
          categoria: f.categoria,
          fotoPropia: f.foto,
        },
        fila: null,
        nota: null,
      }
    }
    case 'hecho': {
      const f = diaDe(hero.sesion.asignacionId, hero.sesion.diaId)
      const partes = [`${hero.minutos} min`, `${hero.hechos} de ${hero.total} ejercicios`]
      if (hero.sesion.sensacion) partes.push(ETIQUETA_SENSACION[hero.sesion.sensacion].toLowerCase())
      const p = hero.proximo
      return {
        portada: {
          antetitulo: `Hecho hoy · ${hora(hero.sesion.finalizadaEn ?? hero.sesion.actualizadaEn)}`,
          titulo: hero.sesion.rutina,
          subtitulo: partes.join(' · '),
          boton: { texto: 'Ver resumen', alTocar: () => navegar(rutaResumen(hero.sesion.id)) },
          categoria: f.categoria,
          fotoPropia: f.foto,
        },
        fila: p ? { texto: `Próximo: ${p.dia.nombre}`, alTocar: () => navegar(rutaDetalleRutina(p.asignacion.id, p.dia.id, p.fecha ?? undefined)) } : null,
        nota: null,
      }
    }
    case 'suelto': {
      const p = hero.proximo
      return {
        portada: {
          antetitulo: 'Hoy hiciste otra cosa',
          titulo: hero.sesion.rutina,
          subtitulo: p ? `Tu rutina sigue donde estaba: el próximo es ${p.dia.nombre}.` : 'Quedó en tu progreso.',
          boton: { texto: 'Ver resumen', alTocar: () => navegar(rutaResumen(hero.sesion.id)) },
          categoria: sueltoFoto.categoria,
          fotoPropia: null,
        },
        fila: p ? { texto: 'Hacer también el de hoy', alTocar: () => navegar(rutaDetalleRutina(p.asignacion.id, p.dia.id, hoyISO)) } : null,
        nota: null,
      }
    }
    case 'toca': {
      const { asignacion: a, dia } = hero
      const ejercicios = cantidadEjercicios(dia)
      const datos = [tipoDeEntrenamiento(dia), `${estimarDuracionMinutos(dia)} min`, `${ejercicios} ${ejercicios === 1 ? 'ejercicio' : 'ejercicios'}`]
      const donde = !hero.enOrden ? 'Entrenamiento de hoy' : hero.propio ? 'Tu plan' : 'Te sigue en tu rutina'
      return {
        portada: {
          antetitulo: `${donde} · día ${hero.numero} de ${hero.total}`,
          titulo: dia.nombre,
          subtitulo: datos.filter(Boolean).join(' · '),
          boton: { texto: 'Ver rutina', alTocar: () => navegar(rutaDetalleRutina(a.id, dia.id, hoyISO)) },
          categoria: dia.categoria ?? null,
          fotoPropia: a.plantilla.foto,
        },
        fila: hero.propio ? { texto: 'Cambiar de plan', alTocar: () => navegar(rutaElegirPlan()) } : null,
        nota: null,
      }
    }
    case 'descanso': {
      const p = hero.proximo
      const cuando = p?.fecha ? `, el ${nombreDia(desdeFechaISO(p.fecha), 'long')}` : ''
      return {
        portada: {
          antetitulo: 'Hoy no te toca',
          titulo: 'Descanso',
          subtitulo: p ? `El próximo es ${p.dia.nombre}${cuando}.` : 'No hay entrenamiento para hoy.',
          boton: { texto: 'Hacer algo suave', alTocar: () => navegar(rutaEntrenarHoy({ zonas: ['movilidad'] })) },
          categoria: 'movilidad',
          fotoPropia: null,
        },
        fila: p ? { texto: 'Hacerla hoy', alTocar: () => navegar(rutaDetalleRutina(p.asignacion.id, p.dia.id, hoyISO)) } : null,
        nota: null,
      }
    }
    case 'sin_rutina':
      return {
        portada: {
          antetitulo: 'Todavía no tenés plan',
          titulo: 'Armemos tu semana',
          subtitulo: 'Elegí cuántos días podés venir y te damos un plan.',
          boton: { texto: 'Elegir mi plan', alTocar: () => navegar(rutaElegirPlan()) },
          categoria: 'fuerza-cuerpo-completo',
          fotoPropia: null,
        },
        fila: { texto: 'Entrenar algo hoy', alTocar: () => navegar(rutaEntrenarHoy()) },
        nota: '¿Tenés profe? Te va a armar la rutina y la vas a ver acá.',
      }
    case 'terminada': {
      const a = hero.asignacion
      const dias = a.fechaFin ? (desdeFechaISO(a.fechaFin).getTime() - desdeFechaISO(a.fechaInicio).getTime()) / 86_400_000 + 1 : 0
      const semanas = Math.max(1, Math.round(dias / 7))
      return {
        portada: {
          antetitulo: 'Terminaste tu rutina',
          titulo: 'Bien hecho',
          subtitulo: `${a.plantilla.nombre} · ${semanas} ${semanas === 1 ? 'semana' : 'semanas'} · ${hero.entrenamientos} ${hero.entrenamientos === 1 ? 'entrenamiento' : 'entrenamientos'}.`,
          boton: { texto: 'Ver cómo te fue', alTocar: () => navegar('/cliente/progreso') },
          categoria: a.plantilla.dias[0]?.categoria ?? 'fuerza-cuerpo-completo',
          fotoPropia: a.plantilla.foto,
        },
        fila: null,
        nota: 'Pedile a tu profe la próxima rutina: cuando te la arme, la vas a ver acá.',
      }
    }
  }
}
