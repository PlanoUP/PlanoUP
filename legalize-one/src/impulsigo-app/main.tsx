// Entrada própria das páginas da Impulsigo (/inicio e /corretores): só React, o roteador e as páginas
// comerciais — sem o site das imobiliárias, o painel ou o Supabase no carregamento inicial.
// Gerada por um build separado (vite.impulsigo.config.ts); o vercel.json aponta as duas rotas para cá.
import './fonts.css'
import '../index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { captureAttribution } from '@/lib/attribution'
import { PAGES, router } from './router'

captureAttribution()

const render = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )

// O HTML chega com o topo desenhado: carrega a página antes de montar, para trocar o desenho estático
// direto pelo conteúdo (sem tela vazia) e sem repetir a animação de entrada do topo.
const page = PAGES[window.location.pathname as keyof typeof PAGES]
if (page) {
  if (document.getElementById('root')?.childElementCount) document.documentElement.classList.add('ipg-shell')
  page.preload().then(render, render)
} else render()
