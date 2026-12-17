import type { CapacitorConfig } from '@capacitor/cli'

/**
 * La app del socio para iPhone (Capacitor). Es la misma app web, construida en `dist-ios`
 * con `npm run build:ios`. El Bundle ID es el de la app «Ition Gym» que ITION ya tiene en
 * App Store Connect (ID de Apple 6758112741), así sale como actualización de esa.
 */
const config: CapacitorConfig = {
  appId: 'com.app.itiongym',
  appName: 'ITION',
  webDir: 'dist-ios',
  backgroundColor: '#081c22',
  ios: {
    // La app maneja sola el área segura (env(safe-area-inset-*)).
    contentInset: 'never',
    backgroundColor: '#081c22',
    // Sin el rebote de Safari al tirar de más arriba o abajo.
    scrollEnabled: true,
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    // La pantalla de carga de verdad es la de index.html: la nativa dura lo mínimo, con el mismo color.
    SplashScreen: { launchShowDuration: 0, launchAutoHide: true, backgroundColor: '#081c22', showSpinner: false },
    StatusBar: { style: 'DARK', overlaysWebView: true },
    LocalNotifications: { sound: 'default' },
  },
}

export default config
