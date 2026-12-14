import { requireSupabase } from '@/lib/supabase'
import { PanelError } from './propertiesApi'
import { exclusiveSite } from './publicLinks'

/** Painel da plataforma: imobiliárias clientes (RPCs `platform_*`, só admin da plataforma). */

/** `pending`: cadastro aberto do corretor aguardando aprovação (migration 0013). */
export type TenantStatus = 'active' | 'suspended' | 'pending'

export interface PlatformTenant {
  id: string
  slug: string
  name: string
  status: TenantStatus
  plan: string
  createdAt: string
  members: number
  properties: number
  published: number
  leads30d: number
  owner: { name: string; email: string } | null
  domains: string[]
  kind?: 'agency' | 'solo'
  /** Endereço da página do corretor (`/corretor/<profileSlug>`), só em contas de corretor (migration 0020). */
  profileSlug?: string | null
  /** Site exclusivo do corretor (campo "Site" em Meu site), quando preenchido. */
  site?: string | null
  /** Assinatura (migration 0018). */
  subscription?: {
    status: SubscriptionStatus
    periodEnd: string | null
    monthly: number | null
    setup: number | null
    startedAt: string | null
    graceDays: number
    overdue: boolean
  } | null
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled'
export const SUBSCRIPTION_LABELS: Record<SubscriptionStatus, string> = {
  trialing: 'Em implantação',
  active: 'Ativa',
  past_due: 'Em atraso',
  canceled: 'Cancelada',
}

export interface PlanOption {
  code: string
  name: string
  limits: { max_properties?: number | null; max_users?: number | null; max_brokers?: number | null }
}

const MESSAGES: Record<string, string> = {
  not_allowed: 'Só o administrador da plataforma pode fazer isso.',
  invalid_name: 'Informe o nome da imobiliária (2 a 120 letras).',
  invalid_slug: 'Endereço curto inválido: use letras minúsculas, números e hífen (3 a 48).',
  slug_taken: 'Já existe uma imobiliária com este endereço curto.',
  invalid_plan: 'Plano inválido.',
  invalid_domain: 'Domínio inválido. Exemplo: www.imobiliaria.com.br',
  domain_taken: 'Este domínio já está ligado a outra imobiliária.',
  tenant_not_found: 'Imobiliária não encontrada.',
}

function fail(error: { message?: string }): never {
  const code = Object.keys(MESSAGES).find((k) => error.message?.includes(k))
  throw new PanelError(code ? MESSAGES[code] : 'Não foi possível concluir agora. Tente novamente em instantes.')
}

export async function listTenants(): Promise<PlatformTenant[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.rpc('platform_list_tenants')
  if (error) fail(error)
  const tenants = (data ?? []) as PlatformTenant[]
  const solo = tenants.filter((t) => t.kind === 'solo').map((t) => t.id)
  if (!solo.length) return tenants
  // Site exclusivo do corretor; se a leitura falhar, o "Ver site" segue com a página /corretor/.
  const { data: brokers } = await supabase.from('brokers').select('tenant_id, social_links').in('tenant_id', solo)
  const sites = new Map<string, string>()
  for (const b of brokers ?? []) {
    const site = exclusiveSite((b.social_links as { site?: unknown } | null)?.site)
    if (site && !sites.has(b.tenant_id as string)) sites.set(b.tenant_id as string, site)
  }
  return tenants.map((t) => (sites.has(t.id) ? { ...t, site: sites.get(t.id) } : t))
}

export async function listPlans(): Promise<PlanOption[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.from('plans').select('code, name, limits').eq('active', true).order('position')
  if (error) fail(error)
  return (data ?? []) as PlanOption[]
}

export async function createTenant(input: { name: string; slug: string; plan: string; hostname: string }): Promise<string> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.rpc('platform_create_tenant', {
    p_name: input.name,
    p_slug: input.slug,
    p_plan: input.plan,
    p_hostname: input.hostname || null,
  })
  if (error) fail(error)
  return data as string
}

export async function updateTenant(tenantId: string, change: { plan?: string; status?: TenantStatus }): Promise<void> {
  const supabase = await requireSupabase()
  const { error } = await supabase.rpc('platform_update_tenant', {
    p_tenant_id: tenantId,
    p_plan: change.plan ?? null,
    p_status: change.status ?? null,
  })
  if (error) fail(error)
}

export async function addDomain(tenantId: string, hostname: string): Promise<string> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.rpc('platform_add_domain', { p_tenant_id: tenantId, p_hostname: hostname })
  if (error) fail(error)
  return data as string
}

/** Endereço curto sugerido a partir do nome ("Imobiliária São João" → "imobiliaria-sao-joao"). */
export function suggestSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '')
}

type SiteTarget = Pick<PlatformTenant, 'slug' | 'domains'> & Partial<Pick<PlatformTenant, 'kind' | 'profileSlug' | 'site'>>

/**
 * Site da conta: domínio próprio; senão o site exclusivo do corretor; senão a página `/corretor/<endereço>`
 * e imobiliária abre a pré-visualização `?previa=` (que só existe para imobiliária).
 */
export function siteUrl(tenant: SiteTarget, origin = window.location.origin): string {
  if (tenant.domains[0]) return `https://${tenant.domains[0]}`
  if (tenant.kind === 'solo' && tenant.site) return tenant.site
  if (tenant.kind === 'solo') return `${origin}/corretor/${tenant.profileSlug || tenant.slug}`
  return `${origin}/?previa=${tenant.slug}`
}

/** Link de entrada no painel (com a marca da imobiliária quando ainda não há domínio). */
export function loginUrl(tenant: SiteTarget, origin = window.location.origin): string {
  if (tenant.domains[0]) return `https://${tenant.domains[0]}/entrar`
  if (tenant.kind === 'solo') return `${origin}/entrar`
  return `${origin}/entrar?previa=${tenant.slug}`
}

// ---------------------------------------------------------------------------------------------
// Assinaturas e pagamentos (migration 0018). Valores de cadastro: não substituem a contabilidade.
// ---------------------------------------------------------------------------------------------
export interface PlatformOverviewData {
  clients: { total: number; active: number; pending: number; trialing: number; suspended: number; canceled: number; overdue: number }
  mrr: number
  byPlan: Record<string, number>
  newContracts30d: number
  cancellations30d: number
  payments: { setupTotal: number; received30d: number; monthly30d: number }
  infra: { databaseBytes: number; storageBytes: number; storageObjects: number }
}

export async function platformOverview(): Promise<PlatformOverviewData | null> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.rpc('platform_overview')
  if (error) return null
  return data as PlatformOverviewData
}

export interface Payment {
  id: string
  kind: 'setup' | 'monthly' | 'addon' | 'refund'
  amount: number
  paid_at: string
  reference_month: string | null
  method: string | null
  notes: string | null
}

export interface TenantBilling {
  subscription: {
    status: SubscriptionStatus
    plan_code: string
    current_period_end: string | null
    monthly_amount: number | null
    setup_amount: number | null
    grace_days: number
    notes: string | null
    started_at: string | null
    canceled_at: string | null
    cancel_reason: string | null
  } | null
  payments: Payment[]
  log: { action: string; detail: Record<string, unknown>; at: string }[]
  onboarding: { company: string | null; segment: string; goal: string | null; requested_plan: string | null } | null
}

export async function tenantBilling(tenantId: string): Promise<TenantBilling> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.rpc('platform_tenant_billing', { p_tenant_id: tenantId })
  if (error) fail(error)
  return data as TenantBilling
}

export async function setSubscription(
  tenantId: string,
  change: {
    plan?: string
    status?: SubscriptionStatus
    periodEnd?: string | null
    monthly?: number | null
    setup?: number | null
    graceDays?: number | null
    notes?: string | null
    activateTenant?: boolean
    cancelReason?: string | null
  },
): Promise<void> {
  const supabase = await requireSupabase()
  const { error } = await supabase.rpc('platform_set_subscription', {
    p_tenant_id: tenantId,
    p_plan: change.plan ?? null,
    p_status: change.status ?? null,
    p_period_end: change.periodEnd ?? null,
    p_monthly: change.monthly ?? null,
    p_setup: change.setup ?? null,
    p_grace: change.graceDays ?? null,
    p_notes: change.notes ?? null,
    p_activate_tenant: change.activateTenant ?? false,
    p_cancel_reason: change.cancelReason ?? null,
  })
  if (error) fail(error)
}

export async function recordPayment(
  tenantId: string,
  input: { kind: Payment['kind']; amount: number; paidAt: string; method: string; notes?: string },
): Promise<void> {
  if (!input.amount) throw new PanelError('Informe o valor recebido.')
  const supabase = await requireSupabase()
  const { error } = await supabase.rpc('platform_record_payment', {
    p_tenant_id: tenantId,
    p_kind: input.kind,
    p_amount: input.kind === 'refund' ? -Math.abs(input.amount) : input.amount,
    p_paid_at: input.paidAt,
    p_method: input.method || null,
    p_reference_month: null,
    p_notes: input.notes?.trim() || null,
  })
  if (error) fail(error)
}
