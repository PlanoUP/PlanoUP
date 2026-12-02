import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import Home from '@/pages/Home'
import NotFound from '@/pages/NotFound'
import {
  Account,
  AuthRoot,
  BrokerLayout,
  BrokerProfile,
  BusinessCard,
  DashboardHome,
  DashboardLayout,
  LeadDetail,
  LeadImport,
  ResetPassword,
  Signup,
  Terms,
  PlatformPrivacy,
  SalesDashboard,
  ClientList,
  ClientEditor,
  ClientDetail,
  ApprovedReport,
  Materials,
  LeadList,
  Login,
  More,
  Agenda,
  Platform,
  Properties,
  PropertyDetails,
  PropertyEditor,
  Privacy,
  PropertyList,
  Results,
  Sell,
  Team,
  TenantSettingsPage,
  MySite,
  ImpulsigoHome,
  ImpulsigoCorretor,
} from './lazyPages'

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>{node}</Suspense>
}

export const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    errorElement: <NotFound />,
    children: [
      { index: true, element: <Home /> },
      { path: 'imoveis', element: withSuspense(<Properties />) },
      { path: 'imovel/:slug', element: withSuspense(<PropertyDetails />) },
      { path: 'vender', element: withSuspense(<Sell />) },
      { path: 'privacidade', element: withSuspense(<Privacy />) },
      { path: '*', element: <NotFound /> },
    ],
  },
  // Páginas da Impulsigo: fora do site da imobiliária (layout e marca próprios).
  { path: 'inicio', element: withSuspense(<ImpulsigoHome />), errorElement: <NotFound /> },
  { path: 'termos', element: withSuspense(<Terms />), errorElement: <NotFound /> },
  { path: 'politica-de-privacidade', element: withSuspense(<PlatformPrivacy />), errorElement: <NotFound /> },
  { path: 'corretores', element: withSuspense(<ImpulsigoCorretor />), errorElement: <NotFound /> },
  // Cartão de visita digital do corretor: página compacta, sem o layout da página profissional.
  { path: 'corretor/:brokerSlug/cartao', element: withSuspense(<BusinessCard />), errorElement: <NotFound /> },
  {
    // Página profissional do corretor: layout próprio (o corretor é a marca); a página do imóvel é a mesma do site.
    path: 'corretor/:brokerSlug',
    element: withSuspense(<BrokerLayout />),
    errorElement: <NotFound />,
    children: [
      { index: true, element: withSuspense(<BrokerProfile />) },
      { path: 'imovel/:slug', element: withSuspense(<PropertyDetails />) },
      { path: '*', element: withSuspense(<BrokerProfile />) },
    ],
  },
  {
    // Painel da imobiliária (fora do layout público).
    element: withSuspense(<AuthRoot />),
    errorElement: <NotFound />,
    children: [
      { path: 'entrar', element: withSuspense(<Login />) },
      { path: 'cadastro', element: withSuspense(<Signup />) },
      { path: 'redefinir-senha', element: withSuspense(<ResetPassword />) },
      {
        path: 'dashboard',
        element: withSuspense(<DashboardLayout />),
        children: [
          { index: true, element: withSuspense(<DashboardHome />) },
          { path: 'imoveis', element: withSuspense(<PropertyList />) },
          { path: 'imoveis/novo', element: withSuspense(<PropertyEditor />) },
          { path: 'imoveis/:id', element: withSuspense(<PropertyEditor />) },
          { path: 'contatos', element: withSuspense(<LeadList />) },
          { path: 'contatos/novo', element: withSuspense(<LeadDetail />) },
          { path: 'contatos/importar', element: withSuspense(<LeadImport />) },
          { path: 'contatos/:id', element: withSuspense(<LeadDetail />) },
          { path: 'clientes', element: withSuspense(<ClientList />) },
          { path: 'clientes/novo', element: withSuspense(<ClientEditor />) },
          { path: 'clientes/aprovados', element: withSuspense(<ApprovedReport />) },
          { path: 'materiais', element: withSuspense(<Materials />) },
          { path: 'clientes/:id', element: withSuspense(<ClientDetail />) },
          { path: 'clientes/:id/editar', element: withSuspense(<ClientEditor />) },
          { path: 'resultados', element: withSuspense(<Results />) },
          { path: 'equipe', element: withSuspense(<Team />) },
          { path: 'conta', element: withSuspense(<Account />) },
          { path: 'imobiliaria', element: withSuspense(<TenantSettingsPage />) },
          { path: 'meu-site', element: withSuspense(<MySite />) },
          { path: 'mais', element: withSuspense(<More />) },
          { path: 'agenda', element: withSuspense(<Agenda />) },
          { path: 'comercial', element: withSuspense(<SalesDashboard />) },
          { path: 'plataforma', element: withSuspense(<Platform />) },
          { path: '*', element: withSuspense(<DashboardHome />) },
        ],
      },
    ],
  },
])
