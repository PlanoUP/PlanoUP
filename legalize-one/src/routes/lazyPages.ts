import { createElement, lazy, type ComponentType } from 'react'

// Páginas secundárias carregadas sob demanda (code splitting por rota).
export const Properties = lazy(() => import('@/pages/Properties'))
export const PropertyDetails = lazy(() => import('@/pages/PropertyDetails'))
export const Sell = lazy(() => import('@/pages/Sell'))
export const Privacy = lazy(() => import('@/pages/Privacy'))

// Páginas da Impulsigo (marca-mãe): empresa e Impulsigo Corretor.
// Podem ser pré-carregadas antes do primeiro render (main.tsx): assim o "primeiro quadro" estático do
// HTML é trocado direto pela página, sem passar por uma tela vazia de carregamento.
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
export const ImpulsigoHome = preloadable(() => import('@/pages/impulsigo/ImpulsigoHome'))
export const ImpulsigoCorretor = preloadable(() => import('@/pages/impulsigo/ImpulsigoCorretor'))

// Página profissional do corretor (/corretor/:slug).
export const BrokerLayout = lazy(() => import('@/pages/broker/BrokerLayout'))
export const BrokerProfile = lazy(() => import('@/pages/broker/BrokerProfile'))
export const BusinessCard = lazy(() => import('@/pages/broker/BusinessCard'))

// Área logada (painel): nada disso é baixado por quem só navega no site.
export const AuthRoot = lazy(() => import('@/pages/auth/AuthRoot'))
export const Login = lazy(() => import('@/pages/auth/Login'))
export const DashboardLayout = lazy(() => import('@/pages/dashboard/DashboardLayout'))
export const DashboardHome = lazy(() => import('@/pages/dashboard/DashboardHome'))
export const PropertyList = lazy(() => import('@/pages/dashboard/PropertyList'))
export const PropertyEditor = lazy(() => import('@/pages/dashboard/PropertyEditor'))
export const LeadList = lazy(() => import('@/pages/dashboard/LeadList'))
export const LeadDetail = lazy(() => import('@/pages/dashboard/LeadDetail'))
export const LeadImport = lazy(() => import('@/pages/dashboard/LeadImport'))
export const SalesDashboard = lazy(() => import('@/pages/dashboard/SalesDashboard'))
export const ClientList = lazy(() => import('@/pages/dashboard/ClientList'))
export const ClientEditor = lazy(() => import('@/pages/dashboard/ClientEditor'))
export const ClientDetail = lazy(() => import('@/pages/dashboard/ClientDetail'))
export const ApprovedReport = lazy(() => import('@/pages/dashboard/ApprovedReport'))
export const Materials = lazy(() => import('@/pages/dashboard/Materials'))
export const Results = lazy(() => import('@/pages/dashboard/Results'))
export const Team = lazy(() => import('@/pages/dashboard/Team'))
export const Account = lazy(() => import('@/pages/dashboard/Account'))
export const TenantSettingsPage = lazy(() => import('@/pages/dashboard/TenantSettingsPage'))
export const MySite = lazy(() => import('@/pages/dashboard/MySite'))
export const More = lazy(() => import('@/pages/dashboard/More'))
export const Agenda = lazy(() => import('@/pages/dashboard/Agenda'))
export const Platform = lazy(() => import('@/pages/dashboard/Platform'))

export const Signup = lazy(() => import('@/pages/auth/Signup'))
export const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'))
export const Terms = lazy(() => import('@/pages/legal/Terms'))
export const PlatformPrivacy = lazy(() => import('@/pages/legal/PlatformPrivacy'))
