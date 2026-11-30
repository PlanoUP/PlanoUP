import { useAsyncData } from '@/hooks/useAsyncData'
import { requireSupabase } from '@/lib/supabase'
import type { Workspace } from './workspace'

/**
 * Endereços públicos usados no painel (QR Code, compartilhar, "Ver no site").
 * Corretor autônomo: a página dele (/corretor/<slug>). Imobiliária: o site da conta (este domínio).
 */
export function usePublicLinks(ws: Pick<Workspace, 'kind' | 'brokerId' | 'tenantId'>) {
  const { data: profileSlug } = useAsyncData(async () => {
    if (ws.kind !== 'solo' || !ws.brokerId) return null
    const supabase = await requireSupabase()
    const { data } = await supabase.from('brokers').select('profile_slug').eq('id', ws.brokerId).maybeSingle()
    return (data?.profile_slug as string | null | undefined) ?? null
  }, `public-links:${ws.tenantId}:${ws.brokerId ?? ''}`)
  const origin = window.location.origin
  const base = ws.kind === 'solo' ? (profileSlug ? `${origin}/corretor/${profileSlug}` : null) : origin
  return {
    ready: ws.kind !== 'solo' || profileSlug !== undefined,
    profileSlug: profileSlug ?? null,
    propertyUrl: (slug: string) => (base ? `${base}/imovel/${slug}` : null),
    cardUrl: ws.kind === 'solo' && profileSlug ? `${origin}/corretor/${profileSlug}/cartao` : null,
  }
}
