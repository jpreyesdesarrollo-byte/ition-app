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
import { telonDeCarga } from '@/lib/nativo'

corregirEntrada()
// Una pieza de la versión anterior que ya no está en el servidor: se recarga en la nueva.
window.addEventListener('vite:preloadError', (evento) => {
  if (recargarPorVersionNueva()) evento.preventDefault()
})
initViewportFix()
// En el iPhone, la hora y la batería en blanco mientras está el telón de carga (oscuro).
if (document.documentElement.classList.contains('cargando')) {
  void telonDeCarga(true)
  window.addEventListener('ition-carga-fin', () => void telonDeCarga(false), { once: true })
}

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta el elemento #root en index.html.')

createRoot(raiz).render(
  <StrictMode>
    {resultadoConfig.ok ? <Raiz config={resultadoConfig.config} /> : <ConfiguracionInvalida problemas={resultadoConfig.problemas} />}
  </StrictMode>,
)
