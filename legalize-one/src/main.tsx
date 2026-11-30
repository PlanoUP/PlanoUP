// `/demo`: liga a demonstração do corretor (dados fictícios, sem login) antes do roteador e do backend.
import './demo/boot'
import '@fontsource-variable/inter'
import '@fontsource-variable/inter-tight'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { captureAttribution } from './lib/attribution'
import { ImpulsigoCorretor, ImpulsigoHome } from './routes/lazyPages'

// Origem da visita (UTMs/referrer) registrada na chegada, antes de qualquer navegação interna.
captureAttribution()

const render = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

// Páginas da Impulsigo chegam com o topo já desenhado no HTML: carrega a página antes de montar o app
// para trocar o desenho estático direto pelo conteúdo (sem tela vazia no meio).
const platformPage = { '/inicio': ImpulsigoHome, '/corretores': ImpulsigoCorretor }[window.location.pathname]
if (platformPage) {
  // O topo já está visível: não repete a animação de entrada dele.
  if (document.getElementById('root')?.childElementCount) document.documentElement.classList.add('ipg-shell')
  platformPage.preload().then(render, render)
}
else render()
