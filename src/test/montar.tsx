import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import InicioCliente from '@/apps/cliente/pantallas/inicio'
import DetalleRutina from '@/apps/cliente/pantallas/detalle-rutina'
import EntrenamientoActivo from '@/apps/cliente/pantallas/entrenamiento-activo'
import Progreso from '@/apps/cliente/pantallas/progreso'
import ResumenEntrenamiento from '@/apps/cliente/pantallas/resumen-entrenamiento'
import Programa from '@/apps/cliente/pantallas/programa'
import Entrenamientos from '@/apps/cliente/pantallas/entrenamientos'
import Historial from '@/apps/cliente/pantallas/historial'
import Sueltos from '@/apps/cliente/pantallas/sueltos'
import ElegirPlan from '@/apps/cliente/pantallas/elegir-plan'
import Perfil from '@/apps/cliente/pantallas/perfil'
import Ejercicios from '@/apps/cliente/pantallas/ejercicios'
import Ejercicio from '@/apps/cliente/pantallas/ejercicio'
import EntrenarHoy from '@/apps/cliente/pantallas/entrenar-hoy'
import Acceso from '@/apps/cliente/pantallas/acceso'
import { SesionProvider } from '@/core/auth/sesion'
import { AvisosProvider } from '@/core/notifications/avisos'
import { PERFIL_DEMO } from '@/demo/datos'
import { RepositoriosProvider, type Repositorios } from '@/features/repositorios'

/** Monta las pantallas del cliente (sin el layout ni la barra inferior). */
export function montarCliente(repos: Repositorios, inicial = '/cliente') {
  const router = createMemoryRouter(
    [
      { path: '/cliente', element: <InicioCliente /> },
      { path: '/cliente/rutina/:asignacionId/:diaId', element: <DetalleRutina /> },
      { path: '/cliente/entrenar/:asignacionId/:diaId', element: <EntrenamientoActivo /> },
      { path: '/cliente/progreso', element: <Progreso /> },
      { path: '/cliente/resumen/:sesionId', element: <ResumenEntrenamiento /> },
      { path: '/cliente/programa/:asignacionId', element: <Programa /> },
      { path: '/cliente/entrenamientos', element: <Entrenamientos /> },
      { path: '/cliente/entrenamientos/historial', element: <Historial /> },
      { path: '/cliente/sueltos', element: <Sueltos /> },
      { path: '/cliente/elegir-plan', element: <ElegirPlan /> },
      { path: '/cliente/perfil', element: <Perfil /> },
      { path: '/cliente/entrenamientos/ejercicios', element: <Ejercicios /> },
      { path: '/cliente/ejercicio/:id', element: <Ejercicio /> },
      { path: '/cliente/entrenar-hoy', element: <EntrenarHoy /> },
      { path: '/cliente/acceso', element: <Acceso /> },
    ],
    { initialEntries: [inicial] },
  )
  return {
    router,
    ...render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <SesionProvider sesionDemo={PERFIL_DEMO}>
          <RepositoriosProvider valor={repos}>
            <AvisosProvider>
              <RouterProvider router={router} />
            </AvisosProvider>
          </RepositoriosProvider>
        </SesionProvider>
      </QueryClientProvider>,
    ),
  }
}
