import { lazy, Suspense, useMemo } from 'react'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router'
import { AppGate, CreateAccount, Login, ResetPassword } from './app/Auth.tsx'
import { Shell } from './app/Shell.tsx'
import { StoreProvider } from './app/store.tsx'
import { Loading } from './components/ui.tsx'
import { DemoRepo } from './data/demoRepo.ts'
import { Dashboard } from './pages/Dashboard.tsx'
import { Funnel } from './pages/Funnel.tsx'
import { LeadPage } from './pages/LeadPage.tsx'
import { More } from './pages/More.tsx'
import { Properties, PropertyPage } from './pages/Properties.tsx'
import { Scripts } from './pages/Scripts.tsx'
import { Site } from './pages/Site.tsx'
import { Today } from './pages/Today.tsx'

const Landing = lazy(() => import('./landing/Landing.tsx'))
const PublicSite = lazy(() => import('./site/BrokerSite.tsx').then((m) => ({ default: m.PublicSite })))
const ExampleSite = lazy(() => import('./site/BrokerSite.tsx').then((m) => ({ default: m.ExampleSite })))
const Terms = lazy(() => import('./landing/Legal.tsx').then((m) => ({ default: m.Terms })))
const Privacy = lazy(() => import('./landing/Legal.tsx').then((m) => ({ default: m.Privacy })))

const appRoutes = [
  { index: true, element: <Today /> },
  { path: 'funil', element: <Funnel /> },
  { path: 'contatos/novo', element: <LeadPage /> },
  { path: 'contatos/:id', element: <LeadPage /> },
  { path: 'imoveis', element: <Properties /> },
  { path: 'imoveis/novo', element: <PropertyPage /> },
  { path: 'imoveis/:id', element: <PropertyPage /> },
  { path: 'scripts', element: <Scripts /> },
  { path: 'painel', element: <Dashboard /> },
  { path: 'site', element: <Site /> },
  { path: 'mais', element: <More /> },
]

function Demo() {
  // /demo?plano=essencial mostra a conta Essencial (com as telas de upgrade); padrão: Pro.
  const repo = useMemo(() => new DemoRepo(new Date(), new URLSearchParams(window.location.search).get('plano') === 'essencial' ? 'essencial' : 'pro'), [])
  return (
    <StoreProvider repo={repo} base="/demo">
      <Shell />
    </StoreProvider>
  )
}

function NotFound() {
  return (
    <div className="auth">
      <div className="auth-box">
        <h1>Página não encontrada</h1>
        <a className="btn btn-block" href="/">
          Ir para o início
        </a>
      </div>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: (
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    ),
    children: [
      { path: '/', element: <Landing /> },
      { path: '/c/:slug', element: <PublicSite /> },
      { path: '/site-exemplo', element: <ExampleSite /> },
      { path: '/termos', element: <Terms /> },
      { path: '/privacidade', element: <Privacy /> },
      { path: '/entrar', element: <Login /> },
      { path: '/criar-conta', element: <CreateAccount /> },
      { path: '/redefinir-senha', element: <ResetPassword /> },
      {
        path: '/app',
        element: (
          <AppGate>
            <Shell />
          </AppGate>
        ),
        children: appRoutes,
      },
      { path: '/demo', element: <Demo />, children: appRoutes },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
