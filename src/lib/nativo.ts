import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { KeepAwake } from '@capacitor-community/keep-awake'
import { ScreenBrightness } from '@capacitor-community/screen-brightness'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { StatusBar, Style } from '@capacitor/status-bar'

/**
 * Lo propio del iPhone (app de Capacitor). En la web cada función no hace nada
 * o usa lo que el navegador tenga, así la misma pantalla sirve en los dos lados.
 * Si algo del teléfono falla, la app sigue: nada de esto es imprescindible.
 */
export const esApp = () => Capacitor.isNativePlatform()

/** El aviso del fin del descanso usa siempre el mismo id: hay uno solo a la vez. */
export const ID_AVISO_DESCANSO = 4101

const callado = async (fn: () => Promise<unknown>) => {
  try {
    await fn()
  } catch {
    // El teléfono no pudo: la app sigue igual.
  }
}

/** suave: tocar algo (una serie hecha); exito: terminar el entrenamiento; aviso: terminó el descanso; error: algo no se pudo. */
export async function vibrar(tipo: 'suave' | 'exito' | 'aviso' | 'error'): Promise<void> {
  if (!esApp()) {
    if (tipo === 'aviso') await callado(async () => navigator.vibrate?.([120, 80, 120]))
    return
  }
  await callado(() =>
    tipo === 'suave'
      ? Haptics.impact({ style: ImpactStyle.Light })
      : Haptics.notification({
          type: tipo === 'exito' ? NotificationType.Success : tipo === 'error' ? NotificationType.Error : NotificationType.Warning,
        }),
  )
}

/** Mientras entrena, que el celular no se bloquee entre series. */
export async function pantallaPrendida(si: boolean): Promise<void> {
  if (!esApp()) return
  await callado(() => (si ? KeepAwake.keepAwake() : KeepAwake.allowSleep()))
}

/** Para mostrar el QR en la entrada: brillo al máximo. Devuelve cómo volver al brillo de antes. */
export async function brilloAlMaximo(): Promise<() => Promise<void>> {
  if (!esApp()) return async () => {}
  let antes: number | null = null
  await callado(async () => {
    antes = (await ScreenBrightness.getBrightness()).brightness
    await ScreenBrightness.setBrightness({ brightness: 1 })
  })
  return async () => {
    if (antes !== null) await callado(() => ScreenBrightness.setBrightness({ brightness: antes! }))
  }
}

/** Avisa con una notificación cuando termina el descanso (sirve con el celular bloqueado). */
export async function avisarFinDescanso(terminaEn: Date, texto: string): Promise<void> {
  if (!esApp() || terminaEn.getTime() <= Date.now()) return
  await callado(async () => {
    const permiso = await LocalNotifications.checkPermissions()
    const display = permiso.display === 'granted' ? permiso.display : (await LocalNotifications.requestPermissions()).display
    if (display !== 'granted') return
    await LocalNotifications.schedule({
      notifications: [{ id: ID_AVISO_DESCANSO, title: 'Terminó el descanso', body: texto, schedule: { at: terminaEn } }],
    })
  })
}

export async function cancelarAvisoDescanso(): Promise<void> {
  if (!esApp()) return
  await callado(() => LocalNotifications.cancel({ notifications: [{ id: ID_AVISO_DESCANSO }] }))
}

/** Pide el permiso de avisos (en primer plano, para que la pregunta se vea). */
export async function pedirPermisoAvisos(): Promise<void> {
  if (!esApp()) return
  await callado(async () => {
    const permiso = await LocalNotifications.checkPermissions()
    if (permiso.display === 'prompt' || permiso.display === 'prompt-with-rationale') await LocalNotifications.requestPermissions()
  })
}

/** El menú de compartir del teléfono (o el del navegador). Devuelve si se pudo abrir. */
export async function compartir({ titulo, texto }: { titulo: string; texto: string }): Promise<boolean> {
  if (esApp()) {
    try {
      await Share.share({ title: titulo, text: texto, dialogTitle: titulo })
      return true
    } catch {
      return false
    }
  }
  if (typeof navigator.share !== 'function') return false
  try {
    await navigator.share({ title: titulo, text: texto })
    return true
  } catch {
    return false
  }
}

/** La que pidió la pantalla de ahora; mientras está el telón de carga (oscuro) va siempre clara. */
let pedida: 'clara' | 'oscura' = 'oscura'
let tapada = false
const aplicar = (letra: 'clara' | 'oscura') => callado(() => StatusBar.setStyle({ style: letra === 'clara' ? Style.Dark : Style.Light }))

/** clara: hora y batería en blanco (sobre fotos y el azul); oscura: en negro (sobre el fondo claro). */
export async function barraDeEstado(letra: 'clara' | 'oscura'): Promise<void> {
  pedida = letra
  if (!esApp() || tapada) return
  await aplicar(letra)
}

/** El telón de carga de index.html: mientras está, la barra en blanco; al irse, la de la pantalla. */
export async function telonDeCarga(activo: boolean): Promise<void> {
  tapada = activo
  if (!esApp()) return
  await aplicar(activo ? 'clara' : pedida)
}
