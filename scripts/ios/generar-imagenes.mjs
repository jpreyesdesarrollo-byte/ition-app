// Ícono de la app (1024 px, sin transparencia) y pantalla de inicio nativa del iPhone.
// El ícono (elegido el 18/12, lienzo «App · Ícono nuevo»): el «iT» de ITION en blanco sobre casi negro,
// con el punto y la línea en turquesa. Para rehacerlo: node scripts/ios/generar-imagenes.mjs
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'

const ICONO = 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
const SPLASH = ['', '-1', '-2'].map((s) => `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${s}.png`)

const icono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="f" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#14343E"/><stop offset="1" stop-color="#081A1F"/></radialGradient>
    <linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4FD0D9"/><stop offset="1" stop-color="#077685"/></linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#f)"/>
  <g transform="translate(486 520) scale(9.2) translate(-30 -22)">
    <g transform="skewX(-14) translate(10 0)">
      <circle cx="8.5" cy="6.5" r="5.2" fill="url(#t)"/><path d="M3 15.5h11v27.5H3z" fill="#fff"/><path d="M18 9h37v9.5H42V43H31V18.5H18z" fill="#fff"/>
    </g>
  </g>
  <rect x="250" y="800" width="524" height="22" rx="11" fill="url(#t)"/>
</svg>`

await sharp(Buffer.from(icono)).flatten({ background: '#081A1F' }).png().toFile(ICONO)
// La de inicio nativa es solo el color del telón de index.html, así no se ve un salto.
for (const ruta of SPLASH) {
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: '#081c22' } }).png().toFile(ruta)
}
// La app web usa el mismo ícono: favicon (con las puntas redondeadas) y los del celular al
// agregarla a la pantalla de inicio (el iPhone las redondea solo).
writeFileSync('public/favicon.svg', icono.replace('<rect width="1024" height="1024" fill="url(#f)"/>', '<rect width="1024" height="1024" rx="230" fill="url(#f)"/>'))
for (const [ruta, px] of [['public/icono-180.png', 180], ['public/icono-192.png', 192], ['public/icono-512.png', 512]]) {
  await sharp(Buffer.from(icono)).resize(px, px).flatten({ background: '#081A1F' }).png().toFile(ruta)
}
console.log('ícono (iPhone y web) y pantalla de inicio listos')
