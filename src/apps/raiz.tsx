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
import { escenarioDemo } from '@/demo/escenario'
import { MOVIMIENTOS_HIBRIDOS } from '@/domain/hibrido/movimientos'
import { crearRepositorioHibrido } from '@/features/hibrido/repositorio'
import { RepositoriosProvider, type Repositorios } from '@/features/repositorios'
import { crearAlmacenSesiones } from '@/features/sesiones/almacen-local'
import { ErrorDeRuta } from './error-de-ruta'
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
const ElegirPlan = React.lazy(() => import('./cliente/pantallas/elegir-plan'))
const Sueltos = React.lazy(() => import('./cliente/pantallas/sueltos'))
const Ejercicios = React.lazy(() => import('./cliente/pantallas/ejercicios'))
const Ejercicio = React.lazy(() => import('./cliente/pantallas/ejercicio'))
const EntrenarHoy = React.lazy(() => import('./cliente/pantallas/entrenar-hoy'))
const Entrenamientos = React.lazy(() => import('./cliente/pantallas/entrenamientos'))
const Historial = React.lazy(() => import('./cliente/pantallas/historial'))
const Progreso = React.lazy(() => import('./cliente/pantallas/progreso'))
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
    {
      // Si una pantalla falla al abrirse: recarga si hay versión nueva, o un mensaje en castellano.
      errorElement: <ErrorDeRuta />,
      children: [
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
                { path: 'entrenamientos/ejercicios', element: <Ejercicios /> },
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
            { path: '/cliente/elegir-plan', element: conCarga(<ElegirPlan />) },
            { path: '/cliente/sueltos', element: conCarga(<Sueltos />) },
            { path: '/cliente/ejercicio/:id', element: conCarga(<Ejercicio />) },
            { path: '/cliente/entrenar-hoy', element: conCarga(<EntrenarHoy />) },
          ],
        },
        // Galería de estados de interfaz: solo existe en modo demostración.
        ...(config.modo === 'demo' ? [{ path: '/demo/estados', element: conCarga(<GaleriaEstados />) }] : []),
        { path: '*', element: <NoEncontrada /> },
      ],
    },
  ])
}

function crearRepositorios(config: ConfigApp): Repositorios {
  if (config.modo === 'demo') {
    const escenario = escenarioDemo()
    return crearRepositoriosDemo({
      sinHistorial: escenario === 'nuevo',
      sinRutina: escenario === 'sin-rutina',
      diasFijos: escenario === 'dias-fijos',
    })
  }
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
    catalogo: { catalogo: pendiente, elegirPlan: pendiente, ejercicios: pendiente },
  }
}

/**
 * Solo en modo demostración: se entra como entrenador si la dirección es la
 * del panel («/entrenador»); si no, como el alumno de ejemplo.
 */
function perfilDemo() {
  try {
    const ruta =
      import.meta.env.VITE_RUTEO === 'hash'
        ? window.location.hash.replace(/^#/, '')
        : window.location.pathname.replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '')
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
