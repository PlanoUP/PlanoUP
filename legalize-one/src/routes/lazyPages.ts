import { lazy } from 'react'

// Páginas secundárias carregadas sob demanda (code splitting por rota).
export const Properties = lazy(() => import('@/pages/Properties'))
export const PropertyDetails = lazy(() => import('@/pages/PropertyDetails'))
export const Sell = lazy(() => import('@/pages/Sell'))
export const Privacy = lazy(() => import('@/pages/Privacy'))

// Páginas da Impulsigo (marca-mãe): empresa e Impulsigo Corretor.
export const ImpulsigoHome = lazy(() => import('@/pages/impulsigo/ImpulsigoHome'))
export const ImpulsigoCorretor = lazy(() => import('@/pages/impulsigo/ImpulsigoCorretor'))

// Página profissional do corretor (/corretor/:slug).
export const BrokerLayout = lazy(() => import('@/pages/broker/BrokerLayout'))
export const BrokerProfile = lazy(() => import('@/pages/broker/BrokerProfile'))

// Área logada (painel): nada disso é baixado por quem só navega no site.
export const AuthRoot = lazy(() => import('@/pages/auth/AuthRoot'))
export const Login = lazy(() => import('@/pages/auth/Login'))
export const DashboardLayout = lazy(() => import('@/pages/dashboard/DashboardLayout'))
export const DashboardHome = lazy(() => import('@/pages/dashboard/DashboardHome'))
export const PropertyList = lazy(() => import('@/pages/dashboard/PropertyList'))
export const PropertyEditor = lazy(() => import('@/pages/dashboard/PropertyEditor'))
export const LeadList = lazy(() => import('@/pages/dashboard/LeadList'))
export const LeadDetail = lazy(() => import('@/pages/dashboard/LeadDetail'))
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
export const Platform = lazy(() => import('@/pages/dashboard/Platform'))
