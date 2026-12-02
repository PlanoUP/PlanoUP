import { BarChart3, BookOpenCheck, Building2, CalendarClock, Contact, Globe, Home, Inbox, LayoutDashboard, Network, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import { hasPermission, type Permission, type Role } from '@/lib/permissions'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: boolean
  permission?: Permission
  /** No celular, itens secundários ficam na tela "Mais". */
  secondary?: boolean
  /** Só para o administrador da plataforma (independe do papel na imobiliária ativa). */
  platformOnly?: boolean
  /** Só para quem tem cadastro de corretor na conta ativa (ex.: "Meu site"). */
  brokerOnly?: boolean
  /** Some na conta de corretor autônomo (equipe, cadastro da imobiliária…). */
  agencyOnly?: boolean
  /** Nome no painel do corretor autônomo. */
  soloLabel?: string
  /** No corretor autônomo, fica na barra de baixo do celular (não em "Mais"). */
  soloPrimary?: boolean
  /** Recurso do plano exigido (o banco aplica a mesma regra). */
  feature?: 'crm' | 'public_site'
}

export const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/dashboard/imoveis', label: 'Imóveis', soloLabel: 'Meus imóveis', icon: Home },
  { to: '/dashboard/contatos', label: 'Contatos', soloLabel: 'Meus contatos', icon: Inbox, badge: true },
  { to: '/dashboard/clientes', label: 'Clientes', icon: Contact, agencyOnly: true },
  { to: '/dashboard/agenda', label: 'Agenda', icon: CalendarClock, secondary: true, soloPrimary: true, feature: 'crm' },
  { to: '/dashboard/comercial', label: 'Painel comercial', icon: TrendingUp, secondary: true },
  { to: '/dashboard/meu-site', label: 'Meu site', icon: Globe, brokerOnly: true, secondary: true, feature: 'public_site' },
  { to: '/dashboard/materiais', label: 'Materiais', icon: BookOpenCheck, secondary: true },
  { to: '/dashboard/resultados', label: 'Resultados', icon: BarChart3, permission: 'analytics.view', secondary: true },
  { to: '/dashboard/equipe', label: 'Equipe', icon: Users, permission: 'tenant.users.manage', secondary: true, agencyOnly: true },
  { to: '/dashboard/imobiliaria', label: 'Minha imobiliária', icon: Building2, permission: 'tenant.settings.edit', secondary: true, agencyOnly: true },
  { to: '/dashboard/plataforma', label: 'Central Impulsigo', icon: Network, platformOnly: true, secondary: true },
]

/** Itens do menu visíveis para quem está no painel. */
export function visibleNav(
  role: Role | null | undefined,
  isPlatformAdmin: boolean,
  hasBroker = false,
  solo = false,
  features: { crm: boolean; public_site: boolean } = { crm: true, public_site: true },
): NavItem[] {
  return NAV.filter((item) =>
    item.feature && !features[item.feature]
      ? false
      : item.platformOnly
      ? isPlatformAdmin
      : item.agencyOnly && solo
        ? false
        : item.brokerOnly
          ? hasBroker
          : !item.permission || hasPermission(role, item.permission),
  ).map((item) =>
    solo ? { ...item, label: item.soloLabel ?? item.label, secondary: item.soloPrimary ? false : item.secondary } : item,
  )
}
