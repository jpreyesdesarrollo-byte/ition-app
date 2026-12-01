import * as React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, createHashRouter, RouterProvider } from 'react-router'
import { RutaProtegida } from '@/core/auth/ruta-protegida'
import { SesionProvider } from '@/core/auth/sesion'
import type { ConfigApp } from '@/core/config/entorno'
import { AvisosProvider } from '@/core/notifications/avisos'
import { EstadoCarga } from '@/core/ui/estados'
import { LimiteErrores } from '@/core/ui/limite-errores'
import { PERFIL_DEMO } from '@/demo/datos'
import { PERFIL_ENTRENADOR_DEMO } from '@/demo/hibrido'
import { crearRepositoriosDemo } from '@/demo/repositorios'
import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido } from '@/features/hibrido/repositorio'
import { RepositoriosProvider, type Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { NoEncontrada, RedireccionInicio } from './pantallas-sistema'

// Pantallas con carga diferida: cada una baja su código cuando se abre.
const LayoutCliente = React.lazy(() => import('./cliente/layout-cliente'))
const InicioCliente = React.lazy(() => import('./cliente/pantallas/inicio'))
const PerfilCliente = React.lazy(() => import('./cliente/pantallas/perfil'))
const AccesoCliente = React.lazy(() => import('./cliente/pantallas/acceso'))
const DetalleRutina = React.lazy(() => import('./cliente/pantallas/detalle-rutina'))
const EntrenamientoActivo = React.lazy(() => import('./cliente/pantallas/entrenamiento-activo'))
const ResumenEntrenamiento = React.lazy(() => import('./cliente/pantallas/resumen-entrenamiento'))
const Programa = React.lazy(() => import('./cliente/pantallas/programa'))
const Entrenamientos = React.lazy(() => import('./cliente/pantallas/entrenamientos'))
const Historial = React.lazy(() => import('./cliente/pantallas/historial'))
const Progreso = React.lazy(() => import('./cliente/pantallas/progreso'))
const SesionHibrida = React.lazy(() => import('./cliente/pantallas/sesion-hibrida'))
const EntrenarHibrido = React.lazy(() => import('./cliente/pantallas/entrenar-hibrido'))
const ResultadoHibrido = React.lazy(() => import('./cliente/pantallas/resultado-hibrido'))
const LayoutEntrenador = React.lazy(() => import('./entrenador/layout-entrenador'))
const SesionesEntrenador = React.lazy(() => import('./entrenador/pantallas/sesiones'))
const NuevaSesion = React.lazy(() => import('./entrenador/pantallas/nueva-sesion'))
const Constructor = React.lazy(() => import('./entrenador/pantallas/constructor'))
const Plantillas = React.lazy(() => import('./entrenador/pantallas/plantillas'))
const BibliotecaHibrida = React.lazy(() => import('./entrenador/pantallas/biblioteca'))
const Alumnos = React.lazy(() => import('./entrenador/pantallas/alumnos'))
const FichaAlumno = React.lazy(() => import('./entrenador/pantallas/ficha-alumno'))
const RevisionEjecucion = React.lazy(() => import('./entrenador/pantallas/revision'))
const PaginaIngreso = React.lazy(() => import('@/core/auth/pagina-ingreso').then((m) => ({ default: m.PaginaIngreso })))
const GaleriaEstados = React.lazy(() => import('./galeria-estados'))

function conCarga(elemento: React.ReactNode) {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[480px] px-5 pt-10">
          <EstadoCarga />
        </div>
      }
    >
      {elemento}
    </React.Suspense>
  )
}

function crearRouter(config: ConfigApp) {
  // Publicada como página suelta (VITE_RUTEO=hash), las pantallas van en el «#».
  const crearRouter = import.meta.env.VITE_RUTEO === 'hash' ? createHashRouter : createBrowserRouter
  return crearRouter([
    { path: '/', element: <RedireccionInicio /> },
    { path: '/ingresar', element: conCarga(<PaginaIngreso destino="/" />) },
    {
      element: <RutaProtegida roles={['cliente']} />,
      children: [
        {
          path: '/cliente',
          element: conCarga(<LayoutCliente />),
          children: [
            { index: true, element: <InicioCliente /> },
            { path: 'entrenamientos', element: <Entrenamientos /> },
            { path: 'entrenamientos/historial', element: <Historial /> },
            { path: 'progreso', element: <Progreso /> },
            { path: 'acceso', element: <AccesoCliente /> },
            { path: 'perfil', element: <PerfilCliente /> },
          ],
        },
        // Detalle de rutina: navegación de detalle, sin la barra inferior.
        { path: '/cliente/rutina/:asignacionId/:diaId', element: conCarga(<DetalleRutina />) },
        { path: '/cliente/entrenar/:asignacionId/:diaId', element: conCarga(<EntrenamientoActivo />) },
        { path: '/cliente/resumen/:sesionId', element: conCarga(<ResumenEntrenamiento />) },
        { path: '/cliente/programa/:asignacionId', element: conCarga(<Programa />) },
        { path: '/cliente/hibrido/resultado/:ejecucionId', element: conCarga(<ResultadoHibrido />) },
        { path: '/cliente/hibrido/:asignacionId', element: conCarga(<SesionHibrida />) },
        { path: '/cliente/hibrido/:asignacionId/entrenar', element: conCarga(<EntrenarHibrido />) },
      ],
    },
    {
      element: <RutaProtegida roles={['entrenador']} />,
      children: [
        {
          path: '/entrenador',
          element: conCarga(<LayoutEntrenador />),
          children: [
            { index: true, element: <SesionesEntrenador /> },
            { path: 'sesiones/nueva', element: <NuevaSesion /> },
            { path: 'plantillas', element: <Plantillas /> },
            { path: 'biblioteca', element: <BibliotecaHibrida /> },
            { path: 'alumnos', element: <Alumnos /> },
            { path: 'alumnos/:clienteId', element: <FichaAlumno /> },
            { path: 'ejecuciones/:ejecucionId', element: <RevisionEjecucion /> },
          ],
        },
        // El constructor usa todo el ancho: sin la barra lateral.
        { path: '/entrenador/sesiones/:planId', element: conCarga(<Constructor />) },
      ],
    },
    // Galería de estados de interfaz: solo existe en modo demostración.
    ...(config.modo === 'demo' ? [{ path: '/demo/estados', element: conCarga(<GaleriaEstados />) }] : []),
    { path: '*', element: <NoEncontrada /> },
  ])
}

/**
 * Solo en modo demostración: `?escenario=nuevo` al abrir la app muestra un
 * alumno recién empezado, sin historial (para revisar los estados vacíos).
 */
function escenarioDemo(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('escenario')
  } catch {
    return null
  }
}

function crearRepositorios(config: ConfigApp): Repositorios {
  if (config.modo === 'demo') return crearRepositoriosDemo({ sinHistorial: escenarioDemo() === 'nuevo' })
  // Los repositorios sobre Supabase llegan cuando exista el proyecto.
  const pendiente = () => Promise.reject(new Error('La conexión con Supabase todavía no está implementada.'))
  return {
    sesionesLocales: crearAlmacenSesiones(),
    // Lo planificado y lo entrenado se guarda en el dispositivo; los vínculos con la base llegan con Supabase.
    hibrido: crearRepositorioHibrido({
      movimientos: async () => [...MOVIMIENTOS_HIBRIDOS],
      entrenadorDelPerfil: pendiente,
      clientesDelEntrenador: pendiente,
    }),
    clientes: { clienteDelPerfil: pendiente },
    asignaciones: { delCliente: pendiente },
    sesiones: { fechasCompletadas: pendiente, fechasEnCurso: pendiente, historial: pendiente },
  }
}

/**
 * Solo en modo demostración: se entra como entrenador si la dirección es la
 * del panel («/entrenador»); si no, como el alumno de ejemplo.
 */
function perfilDemo() {
  try {
    const ruta = import.meta.env.VITE_RUTEO === 'hash' ? window.location.hash.replace(/^#/, '') : window.location.pathname.replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '')
    return ruta.startsWith('/entrenador') ? PERFIL_ENTRENADOR_DEMO : PERFIL_DEMO
  } catch {
    return PERFIL_DEMO
  }
}

export function Raiz({ config }: { config: ConfigApp }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  )
  const [router] = React.useState(() => crearRouter(config))
  const [repositorios] = React.useState(() => crearRepositorios(config))
  const [sesionDemo] = React.useState(perfilDemo)

  return (
    <LimiteErrores>
      <QueryClientProvider client={queryClient}>
        <SesionProvider sesionDemo={sesionDemo}>
          <RepositoriosProvider valor={repositorios}>
            <AvisosProvider>
              <RouterProvider router={router} />
            </AvisosProvider>
          </RepositoriosProvider>
        </SesionProvider>
      </QueryClientProvider>
    </LimiteErrores>
  )
}
