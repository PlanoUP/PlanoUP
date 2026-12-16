import { useAsyncData } from '@/hooks/useAsyncData'
import { parseEntitlements, type Entitlements } from '@/lib/entitlements'
import { requireSupabase } from '@/lib/supabase'
import { hasCorretorSchema, hasSaasSchema } from './schema'

export interface Features {
  plan: Entitlements | null
  /** Código do plano no banco (ex.: followup_corretor, que usa outro app). */
  planCode: string | null
  /** Funil completo, agenda, propostas e painel comercial. */
  crm: boolean
  /** Site/perfil público e publicação de imóveis. */
  site: boolean
  /** Banco com as tabelas do CRM (0014) e da operação SaaS (0018). */
  crmSchema: boolean
  saasSchema: boolean
  loading: boolean
}

/** Recursos do plano da conta, como o banco aplica (enquanto carrega, tudo fica liberado para não piscar). */
export function useFeatures(tenantId: string): Features {
  const { data, loading } = useAsyncData(async () => {
    if (!tenantId) return null
    const supabase = await requireSupabase()
    const [{ data: raw }, crmSchema, saasSchema] = await Promise.all([
      supabase.rpc('tenant_entitlements', { p_tenant_id: tenantId }),
      hasCorretorSchema(),
      hasSaasSchema(),
    ])
    const planCode = typeof (raw as { plan?: unknown } | null)?.plan === 'string' ? ((raw as { plan: string }).plan) : null
    return { plan: raw ? parseEntitlements(raw) : null, planCode, crmSchema, saasSchema }
  }, `features:${tenantId}`)
  const plan = data?.plan ?? null
  return {
    plan,
    planCode: data?.planCode ?? null,
    crm: plan ? plan.features.crm : true,
    site: plan ? plan.features.public_site : true,
    crmSchema: data?.crmSchema ?? false,
    saasSchema: data?.saasSchema ?? false,
    loading,
  }
}
