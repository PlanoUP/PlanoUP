// Regras puras do webhook da Cakto (testadas em src/__tests__/caktoWebhook.test.ts).
// Documentação: https://docs.cakto.com.br/conceitos/webhooks.md

/** Eventos que mudam o acesso ao Follow-up. Os demais são aceitos e ignorados. */
export const HANDLED_EVENTS = ['purchase_approved', 'refund', 'chargeback'] as const

const enc = new TextEncoder()

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Comparação em tempo constante (não revela quantos caracteres batem). */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

export type Verdict = { ok: true } | { ok: false; reason: 'no_secret' | 'bad_signature' | 'stale' | 'bad_secret' }

/**
 * Origem da requisição. Preferência: assinatura HMAC nos cabeçalhos (X-Cakto-Signature: v1=<hex> sobre
 * "{timestamp}.{corpo}", tolerância de 5 min). Sem cabeçalhos: campo `secret` do corpo.
 */
export async function verify(opts: {
  secret: string
  rawBody: string
  signature: string | null
  timestamp: string | null
  bodySecret: unknown
  now?: number
}): Promise<Verdict> {
  const secret = opts.secret.trim()
  if (!secret) return { ok: false, reason: 'no_secret' }
  if (opts.signature && opts.timestamp) {
    const ts = Number(opts.timestamp)
    const nowSec = Math.floor((opts.now ?? Date.now()) / 1000)
    const tsSec = ts > 1e12 ? Math.floor(ts / 1000) : ts
    if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > 300) return { ok: false, reason: 'stale' }
    const expected = `v1=${await hmacHex(secret, `${opts.timestamp}.${opts.rawBody}`)}`
    const given = opts.signature.split(',').map((s) => s.trim())
    return given.some((g) => safeEqual(g, expected)) ? { ok: true } : { ok: false, reason: 'bad_signature' }
  }
  return typeof opts.bodySecret === 'string' && safeEqual(opts.bodySecret, secret) ? { ok: true } : { ok: false, reason: 'bad_secret' }
}

export interface Purchase {
  orderId: string
  refId: string | null
  event: string
  email: string
  name: string | null
  phone: string | null
  productId: string | null
  amount: number | null
  paymentMethod: string | null
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : null)

/** Extrai os pedidos do corpo (no Webhook V2, `data` pode ser uma lista). */
export function parsePurchases(body: unknown): Purchase[] {
  const b = (body ?? {}) as { event?: unknown; data?: unknown }
  const event = str(b.event) ?? ''
  const items = Array.isArray(b.data) ? b.data : b.data ? [b.data] : []
  const out: Purchase[] = []
  for (const raw of items) {
    const d = (raw ?? {}) as Record<string, unknown>
    const customer = (d.customer ?? {}) as Record<string, unknown>
    const product = (d.product ?? {}) as Record<string, unknown>
    const orderId = str(d.id)
    const email = str(customer.email)
    if (!orderId || !email) continue
    const amount = typeof d.amount === 'number' ? d.amount : Number(str(d.amount))
    out.push({
      orderId,
      refId: str(d.refId),
      event,
      email: email.toLowerCase(),
      name: str(customer.name),
      phone: str(customer.phone),
      productId: str(product.id),
      amount: Number.isFinite(amount) ? amount : null,
      paymentMethod: str(d.paymentMethod),
    })
  }
  return out
}

const ids = (v: string | undefined) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export type Plan = 'followup_corretor' | 'followup_pro' | 'followup_upgrade'

/**
 * Plano da compra pelo id do produto na Cakto (CAKTO_PRODUCT_ESSENCIAL, CAKTO_PRODUCT_PRO,
 * CAKTO_PRODUCT_UPGRADE). Produto que não é do Follow-up → null (ignorado).
 */
export function planFor(productId: string | null, env: { essencial?: string; pro?: string; upgrade?: string }): Plan | null {
  if (!productId) return null
  if (ids(env.pro).includes(productId)) return 'followup_pro'
  if (ids(env.upgrade).includes(productId)) return 'followup_upgrade'
  if (ids(env.essencial).includes(productId)) return 'followup_corretor'
  return null
}
