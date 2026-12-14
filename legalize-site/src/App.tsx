import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { ProfileProvider } from './components/ProfileContext'
import { SiteDataProvider } from './components/SiteData'
import Home from './pages/Home'
import PropertyPage from './pages/PropertyPage'

// Área do gerente carrega só quando ele entra nela (o visitante não baixa esse código).
const Manager = lazy(() => import('./pages/Manager'))
const PropertyEditor = lazy(() => import('./pages/PropertyEditor'))
const SearchPage = lazy(() => import('./pages/SearchPage'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    // Links como /#contato: espera a página montar e rola até a seção.
    const id = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 60)
    return () => window.clearTimeout(id)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <ProfileProvider>
      <SiteDataProvider>
      <ScrollToTop />
      <Suspense fallback={<p className="wrap mgr muted">Carregando…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/imoveis" element={<SearchPage />} />
          <Route path="/imovel/:slug" element={<PropertyPage />} />
          <Route path="/gerente" element={<Manager />} />
          <Route path="/gerente/imovel/:id" element={<PropertyEditor />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
      </SiteDataProvider>
    </ProfileProvider>
  )
}
