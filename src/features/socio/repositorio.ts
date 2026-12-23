import type { FechaISO } from '@/lib/fechas'

/** Lo del socio que muestran Inicio, Acceso y Perfil (con la base real, de mi_app()). */
export interface DatosSocio {
  nombre: string
  numero: string | null
  plan: string | null
  entrenador: string | null
  /** Hasta cuándo está paga la cuota (null si no tiene plan o la sección está apagada). */
  cuotaVence: FechaISO | null
  activo: boolean
  qrDisponible: boolean
  /** Por qué el QR no sirve hoy (cuota vencida, ficha no activa…). */
  motivoQr: string | null
}

export interface CodigoQr {
  codigo: string
  /** Segundos hasta que hay que pedir otro (la base lo renueva cada 30 s). */
  venceEnSegundos: number
}

export interface RepositorioSocio {
  datos(): Promise<DatosSocio>
  /** El QR de la entrada. Con la base real, firmado por mi_qr(); en la demo, marcado «DEMO». */
  codigoQr(): Promise<CodigoQr>
}

export const clavesSocio = {
  datos: () => ['socio', 'datos'] as const,
  qr: () => ['socio', 'qr'] as const,
}
