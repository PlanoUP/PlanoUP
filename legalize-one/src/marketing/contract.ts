import { integrations } from '@/config/site'
import { getAttribution } from '@/lib/attribution'

/** Conta da Impulsigo na plataforma: os pedidos de contratação chegam no painel dela. */
const IMPULSIGO_TENANT_ID = '00000000-0000-4000-8000-0000000000a1'

export interface ContractRequest {
  name: string
  phone: string
  email?: string
  city?: string
  creci?: string
  plan?: string
  message?: string
  source: string
}

export type ContractResult = { ok: true } | { ok: false; reason: 'not_configured' | 'error' }

/**
 * Pedido de contato comercial (RPC submit_lead, com as validações e o anti-abuso do banco).
 * Vai direto para a conta da Impulsigo — mesmo se o visitante passou pela demonstração antes:
 * o modo demonstração só vale para o painel fictício. Não cria conta nem publica nada.
 */
export async function requestContract(input: ContractRequest): Promise<ContractResult> {
  const { url, anonKey } = integrations.supabase
  if (!url || !anonKey) return { ok: false, reason: 'not_configured' }
  const headers = { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' }
  const { sessionId, utm, referrer } = getAttribution()
  const message = [
    'Produto: Impulsigo Corretor',
    input.plan && `Plano de interesse: ${input.plan}`,
    input.city && `Cidade: ${input.city}`,
    input.creci && `CRECI: ${input.creci}`,
    input.message,
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 2000)
  try {
    const r = await fetch(`${url}/rest/v1/rpc/submit_lead`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_tenant_id: IMPULSIGO_TENANT_ID,
        p_channel: 'form',
        p_name: input.name.trim(),
        p_phone: input.phone.replace(/\D/g, ''),
        p_email: input.email?.trim() || null,
        p_message: message,
        p_source: input.source,
        p_page_path: window.location.pathname,
        p_referrer: referrer || null,
        p_session_id: sessionId,
        p_utm: utm,
      }),
    })
    if (!r.ok) throw new Error(String(r.status))
    const leadId = await r.json()
    void fetch(`${url}/functions/v1/notify-lead`, { method: 'POST', headers, body: JSON.stringify({ leadId }) }).catch(() => undefined)
    return { ok: true }
  } catch {
    return { ok: false, reason: 'error' }
  }
}
