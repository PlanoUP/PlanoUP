import { useAsyncData } from '@/hooks/useAsyncData'
import { parseEntitlements, type Entitlements } from '@/lib/entitlements'
import { requireSupabase } from '@/lib/supabase'

/** Limites e recursos do plano da conta (mesma regra que o banco aplica). `null` enquanto carrega. */
export function usePlan(tenantId: string): Entitlements | null {
  const { data } = useAsyncData(async () => {
    const supabase = await requireSupabase()
    const { data: raw, error } = await supabase.rpc('tenant_entitlements', { p_tenant_id: tenantId })
    if (error) throw error
    return parseEntitlements(raw)
  }, `plan:${tenantId}`)
  return data ?? null
}
