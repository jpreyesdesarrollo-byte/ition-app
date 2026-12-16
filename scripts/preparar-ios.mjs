// Saca de la app del iPhone lo que es solo de la página web: el panel anterior (la
// comparación de diseños), el 404 de GitHub Pages y los encabezados de Cloudflare.
import { rmSync } from 'node:fs'

for (const ruta of ['dist-ios/panel-anterior', 'dist-ios/404.html', 'dist-ios/_headers']) {
  rmSync(ruta, { recursive: true, force: true })
}
console.log('dist-ios listo para el iPhone')
