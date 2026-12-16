// Ícono de la app (1024 px, sin transparencia) y pantalla de inicio nativa del iPhone.
// El ícono: el isotipo «iT» de ITION en blanco sobre el azul de la marca. Cuando ITION
// pase su logo oficial, se cambia el trazado y se vuelve a correr: node scripts/ios/generar-imagenes.mjs
import sharp from 'sharp'

const ICONO = 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
const SPLASH = ['', '-1', '-2'].map((s) => `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${s}.png`)

const icono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs><radialGradient id="f" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#0A6A85"/><stop offset="1" stop-color="#063F50"/></radialGradient></defs>
  <rect width="1024" height="1024" fill="url(#f)"/>
  <g transform="translate(490 512) scale(8.4) translate(-30 -22)">
    <g transform="skewX(-14) translate(10 0)" fill="#fff">
      <circle cx="8.5" cy="6.5" r="5.2"/><path d="M3 15.5h11v27.5H3z"/><path d="M18 9h37v9.5H42V43H31V18.5H18z"/>
    </g>
  </g>
</svg>`

await sharp(Buffer.from(icono)).flatten({ background: '#063F50' }).png().toFile(ICONO)
// La de inicio nativa es solo el color del telón de index.html, así no se ve un salto.
for (const ruta of SPLASH) {
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: '#081c22' } }).png().toFile(ruta)
}
console.log('ícono y pantalla de inicio listos')
