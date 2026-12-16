import { describe, expect, it } from 'vitest'
import { parsePurchases, planFor, safeEqual, verify } from '../../supabase/functions/cakto-webhook/core'

const body = JSON.stringify({ secret: 's3cr3t', event: 'purchase_approved', data: { id: 'ord-1', refId: 'AB12', amount: 97, paymentMethod: 'pix', customer: { name: 'Ana', email: 'Ana@Ex.com', phone: '5584999990000' }, product: { id: 'p1' } } })

async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

describe('webhook da Cakto', () => {
  it('aceita assinatura HMAC válida e recente', async () => {
    const now = Date.now()
    const ts = String(Math.floor(now / 1000))
    const sig = 'v1=' + (await hmac('s3cr3t', `${ts}.${body}`))
    expect(await verify({ secret: 's3cr3t', rawBody: body, signature: sig, timestamp: ts, bodySecret: undefined, now })).toEqual({ ok: true })
    expect(await verify({ secret: 'outro', rawBody: body, signature: sig, timestamp: ts, bodySecret: undefined, now })).toEqual({ ok: false, reason: 'bad_signature' })
    expect(await verify({ secret: 's3cr3t', rawBody: body, signature: sig, timestamp: String(Number(ts) - 900), bodySecret: undefined, now })).toEqual({ ok: false, reason: 'stale' })
  })
  it('sem cabeçalhos, confere o secret do corpo; sem segredo configurado, recusa', async () => {
    expect(await verify({ secret: 's3cr3t', rawBody: body, signature: null, timestamp: null, bodySecret: 's3cr3t' })).toEqual({ ok: true })
    expect(await verify({ secret: 's3cr3t', rawBody: body, signature: null, timestamp: null, bodySecret: 'x' })).toEqual({ ok: false, reason: 'bad_secret' })
    expect(await verify({ secret: ' ', rawBody: body, signature: null, timestamp: null, bodySecret: '' })).toEqual({ ok: false, reason: 'no_secret' })
    expect(safeEqual('abc', 'abd')).toBe(false)
  })
  it('lê pedido único e lista (Webhook V2), ignora pedidos sem e-mail', () => {
    const [p] = parsePurchases(JSON.parse(body))
    expect(p).toMatchObject({ orderId: 'ord-1', email: 'ana@ex.com', productId: 'p1', amount: 97, paymentMethod: 'pix', refId: 'AB12' })
    expect(parsePurchases({ event: 'refund', data: [{ id: 'a', customer: { email: 'x@y.z' } }, { id: 'b', customer: {} }] })).toHaveLength(1)
  })
  it('descobre o plano pelo produto; produto de fora é ignorado', () => {
    const env = { essencial: 'e1', pro: 'p1, p2', upgrade: 'u1' }
    expect(planFor('e1', env)).toBe('followup_corretor')
    expect(planFor('p2', env)).toBe('followup_pro')
    expect(planFor('u1', env)).toBe('followup_upgrade')
    expect(planFor('x', env)).toBeNull()
    expect(planFor(null, env)).toBeNull()
    expect(planFor('e1', {})).toBeNull()
  })
})
