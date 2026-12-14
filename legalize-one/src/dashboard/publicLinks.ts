import { useAsyncData } from '@/hooks/useAsyncData'
import { requireSupabase } from '@/lib/supabase'
import type { Workspace } from './workspace'

/** Site exclusivo do corretor (campo "Site" em Meu site): só endereço https válido. */
export function exclusiveSite(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const v = value.trim().replace(/\/+$/, '')
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(v) ? v : null
}

/**
 * Endereços públicos usados no painel (QR Code, compartilhar, "Ver no site").
 * Corretor autônomo: o site exclusivo dele, se houver, senão a página /corretor/<slug>.
 * Imobiliária: o site da conta (este domínio).
 */
export function usePublicLinks(ws: Pick<Workspace, 'kind' | 'brokerId' | 'tenantId'>) {
  const { data: broker } = useAsyncData(async () => {
    if (ws.kind !== 'solo' || !ws.brokerId) return null
    const supabase = await requireSupabase()
    const { data } = await supabase.from('brokers').select('profile_slug, social_links').eq('id', ws.brokerId).maybeSingle()
    if (!data) return null
    const site = exclusiveSite((data.social_links as { site?: unknown } | null)?.site)
    return { slug: (data.profile_slug as string | null) ?? null, site }
  }, `public-links:${ws.tenantId}:${ws.brokerId ?? ''}`)
  const origin = window.location.origin
  const profileSlug = broker === undefined ? undefined : (broker?.slug ?? null)
  const base =
    ws.kind === 'solo' ? (broker?.site ?? (profileSlug ? `${origin}/corretor/${profileSlug}` : null)) : origin
  return {
    ready: ws.kind !== 'solo' || profileSlug !== undefined,
    profileSlug: profileSlug ?? null,
    propertyUrl: (slug: string) => (base ? `${base}/imovel/${slug}` : null),
    cardUrl: ws.kind === 'solo' && profileSlug ? `${origin}/corretor/${profileSlug}/cartao` : null,
  }
}
