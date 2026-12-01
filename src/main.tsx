import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/core/theme/estilos.css'
import { resultadoConfig } from '@/core/config/entorno'
import { Raiz } from '@/apps/raiz'
import { ConfiguracionInvalida } from '@/apps/pantallas-sistema'
import { iniciarTema } from '@/core/theme/tema'
import { initViewportFix } from '@/lib/viewport-fix'

initViewportFix()
iniciarTema()

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta el elemento #root en index.html.')

createRoot(raiz).render(
  <StrictMode>
    {resultadoConfig.ok ? <Raiz config={resultadoConfig.config} /> : <ConfiguracionInvalida problemas={resultadoConfig.problemas} />}
  </StrictMode>,
)
