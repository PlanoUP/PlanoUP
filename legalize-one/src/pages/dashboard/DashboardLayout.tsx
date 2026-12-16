import { Building2, CircleUser, LogOut, Menu } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/auth/context'
import { RequireAuth } from '@/auth/RequireAuth'
import { Logo } from '@/components/ui/Logo'
import { ImpulsigoLogo } from '@/components/ui/ImpulsigoLogo'
import { isImpulsigoHost } from '@/tenant/platformBrand'
import { PlatformMark } from '@/components/ui/PlatformMark'
import { WorkspaceProvider } from '@/dashboard/WorkspaceProvider'
import { countNewLeads } from '@/dashboard/leadsApi'
import { useFeatures } from '@/dashboard/useFeatures'
import { Onboarding } from '@/onboarding/Onboarding'
import { visibleNav, type NavItem } from '@/dashboard/nav'
import { roleLabelOf, useWorkspaceState } from '@/dashboard/workspace'
import { useAsyncData } from '@/hooks/useAsyncData'
import { ROLE_LABELS } from '@/lib/permissions'
import { enablePanelApp } from '@/pwa/install'
import { cn } from '@/utils/cn'

function NewBadge({ count, className }: { count: number; className?: string }) {
  if (!count) return null
  return (
    <span
      aria-label={`${count} ${count === 1 ? 'contato novo' : 'contatos novos'}`}
      className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[11.5px] font-bold text-navy-950 tabular-nums', className)}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

function TenantSwitcher() {
  const { current, options, select } = useWorkspaceState()
  if (!current) return null
  if (options.length < 2) {
    return <span className="truncate text-[14px] font-semibold text-navy-950">{current.tenantName}</span>
  }
  return (
    <label className="flex min-w-0 items-center gap-2">
      <span className="sr-only">Imobiliária</span>
      <select
        value={current.tenantId}
        onChange={(e) => select(e.target.value)}
        className="h-10 max-w-[220px] truncate rounded-full border border-navy-950/15 bg-white pr-8 pl-4 text-[14px] font-semibold text-navy-950"
      >
        {options.map((o) => (
          <option key={o.tenantId} value={o.tenantId}>
            {o.tenantName}
          </option>
        ))}
      </select>
    </label>
  )
}

const FOLLOWUP_PLAN = 'followup_' // followup_corretor (Essencial) e followup_pro
const FOLLOWUP_URL = (import.meta.env.VITE_FOLLOWUP_URL as string | undefined) || 'https://followup-corretor.vercel.app'

function FollowupAccount({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-sand px-4">
      <div className="w-full max-w-md rounded-3xl border border-navy-950/8 bg-white p-8 text-center">
        <h1 className="font-display text-2xl font-semibold text-navy-950">Sua conta é do Follow-up do Corretor</h1>
        <p className="mt-3 text-[15px] text-slate">Seus contatos, imóveis e scripts ficam no app do Follow-up. Entre por lá com o mesmo e-mail e senha.</p>
        <a href={`${FOLLOWUP_URL}/app`} className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-navy-950 px-6 font-semibold text-white">
          Abrir o Follow-up
        </a>
        <button type="button" onClick={onSignOut} className="mt-3 h-11 w-full rounded-full text-[14px] font-semibold text-navy-950 hover:bg-sand">
          Sair
        </button>
      </div>
    </div>
  )
}

function Shell() {
  const auth = useAuth()
  const { current, options } = useWorkspaceState()
  const location = useLocation()
  const features = useFeatures(current?.tenantId ?? '')
  const nav = visibleNav(current?.role, auth.isPlatformAdmin, Boolean(current?.brokerId), current?.kind === 'solo', {
    crm: features.crm,
    public_site: features.site,
  })
  // Administrador da plataforma: ambiente próprio (azul, marca Impulsigo, menu separado em plataforma × imobiliária).
  const platformView = auth.isPlatformAdmin
  const groups = platformView
    ? [
        { title: 'Plataforma', items: nav.filter((i) => i.end || i.platformOnly) },
        { title: current ? `Em foco: ${current.tenantName}` : 'Imobiliária', items: nav.filter((i) => !i.end && !i.platformOnly) },
      ]
    : [{ title: null, items: nav }]
  const roleLabel = platformView ? ROLE_LABELS.platform_admin : current ? roleLabelOf(current, ROLE_LABELS) : null
  // Barra do celular: rótulos curtos ("Meus imóveis" → "Imóveis").
  // Barra do celular, como em um app: Início, Imóveis, CRM, Agenda (ou Clientes, na imobiliária) e Mais.
  const MOBILE_LABELS: Record<string, string> = { 'Visão geral': 'Início', Contatos: 'CRM', 'Meus contatos': 'CRM' }
  const shortLabel = (label: string) => MOBILE_LABELS[label] ?? label.replace(/^Meus /, '').replace(/^./, (c) => c.toUpperCase())
  const mobileNav: NavItem[] = [
    ...nav.filter((i) => !i.secondary).map((i) => ({ ...i, label: shortLabel(i.label) })),
    { to: '/dashboard/mais', label: 'Mais', icon: Menu },
  ]
  // Senha temporária ou (admin da plataforma) verificação em duas etapas pendente: só "Minha conta".
  const mustChange = (auth.mustChangePassword || auth.mfa === 'enroll_required') && location.pathname !== '/dashboard/conta'
  // Recalcula ao navegar (ex.: depois de atender um contato novo).
  const { data: newLeads } = useAsyncData(
    () => (current ? countNewLeads(current.tenantId) : Promise.resolve(0)),
    `${current?.tenantId}:${location.pathname}`,
  )

  // Conta do Follow-up do Corretor (produto separado): o painel do Impulsigo não faz parte do plano.
  if (features.planCode?.startsWith(FOLLOWUP_PLAN) && !auth.isPlatformAdmin) return <FollowupAccount onSignOut={() => void auth.signOut()} />

  return (
    <div className={cn('min-h-dvh bg-sand pb-20 lg:pb-0', platformView && 'theme-platform')}>
      <header className={cn('sticky top-0 z-30 border-b border-navy-950/8 bg-white/95 backdrop-blur', platformView && 'border-t-4 border-t-navy-700')}>
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6">
          {platformView ? (
            <ImpulsigoLogo />
          ) : current?.kind === 'solo' || isImpulsigoHost() ? (
            <ImpulsigoLogo subtitle="Painel" />
          ) : (
            <Logo />
          )}
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 flex-col items-end sm:flex">
              <TenantSwitcher />
              {roleLabel && <span className="text-[12px] text-slate">{roleLabel}</span>}
            </div>
            <Link
              to="/dashboard/conta"
              aria-label="Minha conta"
              title="Minha conta"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-navy-950 hover:bg-sand"
            >
              <CircleUser className="size-5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => void auth.signOut()}
              aria-label="Sair"
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[14px] font-semibold text-navy-950 hover:bg-sand"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
        {/* Celular: segunda linha só quando há mais de uma imobiliária para escolher (economiza altura). */}
        {options.length > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-navy-950/6 px-4 py-2 sm:hidden">
            <TenantSwitcher />
            {roleLabel && <span className="shrink-0 text-[12px] text-slate">{roleLabel}</span>}
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-[1280px] gap-8 px-4 sm:px-6">
        <nav aria-label="Painel" className="sticky top-24 hidden h-fit w-56 shrink-0 py-8 lg:block">
          {groups.map((group) => (
            <div key={group.title ?? 'menu'} className="mb-5 last:mb-0">
              {group.title && (
                <p className="mb-1.5 truncate px-3 text-[11.5px] font-semibold tracking-[0.14em] text-slate uppercase">{group.title}</p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors',
                          isActive ? 'bg-navy-950 text-white' : 'text-navy-950 hover:bg-white',
                        )
                      }
                    >
                      <item.icon className="size-[18px]" aria-hidden="true" />
                      {item.label}
                      {item.badge && <NewBadge count={newLeads ?? 0} className="ml-auto" />}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {!platformView && <PlatformMark className="mt-8 px-3" />}
        </nav>

        <main className="min-w-0 flex-1 py-6 sm:py-8">
          {mustChange ? (
            <Navigate to="/dashboard/conta" replace />
          ) : current || location.pathname === '/dashboard/conta' ? (
            <>
              {current?.status === 'pending' && (
                <p role="status" className="mb-5 rounded-2xl bg-sky-100 px-4 py-3 text-[14.5px] text-navy-950">
                  <strong>Conta aguardando ativação.</strong> Você já pode configurar tudo. A Impulsigo confirma o plano com você e ativa a conta;
                  {features.site ? ' o site só fica público depois disso.' : ' nada é cobrado automaticamente.'}
                </p>
              )}
              {current?.status === 'suspended' && (
                <p role="alert" className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-[14.5px] text-red-800">
                  <strong>Conta suspensa.</strong> Seus dados estão preservados e o site está fora do ar. Fale com a Impulsigo para reativar.
                </p>
              )}
              <Outlet />
            </>
          ) : !auth.isPlatformAdmin && auth.memberships.length === 0 ? (
            <Onboarding />
          ) : (
            <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-card">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-navy-950 text-gold-400">
                <Building2 className="size-6" aria-hidden="true" />
              </span>
              <h1 className="mt-4 font-display text-[22px] font-bold text-navy-950">Sem imobiliária vinculada</h1>
              <p className="mt-2 text-[15px] text-slate">
                Seu acesso ainda não foi ligado a uma imobiliária. Peça ao gerente para incluir você na equipe.
              </p>
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Painel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-navy-950/10 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid auto-cols-fr grid-flow-col">
          {mobileNav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[12px] font-semibold',
                    isActive ? 'text-navy-950' : 'text-slate',
                  )
                }
              >
                <span className="relative">
                  <item.icon className="size-5" aria-hidden="true" />
                  {item.badge && <NewBadge count={newLeads ?? 0} className="absolute -top-2 left-3" />}
                </span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

/** Painel da imobiliária: área oculta do site (sem links públicos, noindex), exige login. */
export default function DashboardLayout() {
  // Painel instalável no celular (manifesto + service worker só aqui).
  useEffect(() => enablePanelApp(), [])
  return (
    <RequireAuth>
      <WorkspaceProvider>
        <Shell />
      </WorkspaceProvider>
    </RequireAuth>
  )
}
