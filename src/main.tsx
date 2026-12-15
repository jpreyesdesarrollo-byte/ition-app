import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/core/theme/estilos.css'
import { resultadoConfig } from '@/core/config/entorno'
import { Raiz } from '@/apps/raiz'
import '@fontsource-variable/jost'
import { ConfiguracionInvalida } from '@/apps/pantallas-sistema'
import { initViewportFix } from '@/lib/viewport-fix'
import { corregirEntrada } from '@/lib/entrada'
import { recargarPorVersionNueva } from '@/lib/version-nueva'

corregirEntrada()
// Una pieza de la versión anterior que ya no está en el servidor: se recarga en la nueva.
window.addEventListener('vite:preloadError', (evento) => {
  if (recargarPorVersionNueva()) evento.preventDefault()
})
initViewportFix()

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta el elemento #root en index.html.')

createRoot(raiz).render(
  <StrictMode>
    {resultadoConfig.ok ? <Raiz config={resultadoConfig.config} /> : <ConfiguracionInvalida problemas={resultadoConfig.problemas} />}
  </StrictMode>,
)
