/* eslint-disable react/only-export-components -- entrada própria; recarga rápida não se aplica aqui */
import { createElement, lazy, useEffect, type ComponentType } from 'react'
import { createBrowserRouter, useLocation } from 'react-router'

/** Página que pode ser pré-carregada antes do primeiro render (troca direta do "primeiro quadro"). */
function preloadable(factory: () => Promise<{ default: ComponentType }>) {
  let loaded: ComponentType | null = null
  const load = () =>
    factory().then((m) => {
      loaded = m.default
      return m
    })
  const Lazy = lazy(load)
  const Page = () => createElement(loaded ?? Lazy)
  return Object.assign(Page, { preload: load })
}

const ImpulsigoHome = preloadable(() => import('@/pages/impulsigo/ImpulsigoHome'))
const ImpulsigoCorretor = preloadable(() => import('@/pages/impulsigo/ImpulsigoCorretor'))
export const PAGES = { '/inicio': ImpulsigoHome, '/corretores': ImpulsigoCorretor }

/** Qualquer outro endereço pertence ao app principal: navegação completa (outro HTML). */
function Elsewhere() {
  const { pathname, search, hash } = useLocation()
  useEffect(() => {
    window.location.assign(pathname + search + hash)
  }, [pathname, search, hash])
  return null
}

export const router = createBrowserRouter([
  { path: '/inicio', element: <ImpulsigoHome /> },
  { path: '/corretores', element: <ImpulsigoCorretor /> },
  { path: '*', element: <Elsewhere /> },
])
