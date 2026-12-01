import { Link } from 'react-router'
import {
  AvisoPendienteSincronizar,
  AvisoSinConexion,
  EstadoCarga,
  EstadoError,
  EstadoVacio,
} from '@/core/ui/estados'

/**
 * Galería de los estados de interfaz, para revisarlos de un vistazo.
 * Solo en modo demostración. El aviso de sincronización pendiente se ve
 * acá, pero no se usa en ninguna pantalla hasta que la sincronización exista.
 */
export default function GaleriaEstados() {
  return (
    <main className="mx-auto max-w-[480px] space-y-12 px-5 py-8">
      <header className="space-y-2">
        <Link to="/cliente" className="text-[13px] text-tinta-suave underline underline-offset-4">
          Volver al inicio
        </Link>
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">Estados de interfaz</h1>
      </header>
      <Bloque titulo="Carga">
        <EstadoCarga />
      </Bloque>
      <Bloque titulo="Error">
        <EstadoError alReintentar={() => undefined} />
      </Bloque>
      <Bloque titulo="Sin entrenamientos asignados">
        <EstadoVacio titulo="Todavía no tenés un programa" texto="Cuando tu entrenador te asigne una rutina, la vas a ver acá con tu semana organizada." />
      </Bloque>
      <Bloque titulo="Sin conexión">
        <AvisoSinConexion />
      </Bloque>
      <Bloque titulo="Pendiente de sincronizar (no se usa todavía)">
        <AvisoPendienteSincronizar pendientes={3} />
      </Bloque>
    </main>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[13px] text-tinta-suave">{titulo}</h2>
      <div className="border border-linea p-5">{children}</div>
    </section>
  )
}
