// Edge Function `cakto-webhook`: recebe os eventos de venda da Cakto e libera (ou suspende) o acesso ao
// Follow-up do Corretor. Compra aprovada → o comprador cria a conta com o mesmo e-mail em /criar-conta.
// Reembolso ou chargeback → a conta daquele pedido fica suspensa.
//
// Segredos no Supabase: CAKTO_WEBHOOK_SECRET (o "secret" do webhook na Cakto) e os ids dos produtos na Cakto:
// CAKTO_PRODUCT_ESSENCIAL (R$ 97), CAKTO_PRODUCT_PRO (R$ 197) e CAKTO_PRODUCT_UPGRADE (R$ 100).
// Publicar com verify_jwt = false: quem chama é a Cakto.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { HANDLED_EVENTS, parsePurchases, planFor, verify } from './core.ts'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' })
  const rawBody = await req.text()
  if (rawBody.length > 256_000) return json(413, { error: 'too_large' })
  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return json(400, { error: 'invalid_json' })
  }

  const verdict = await verify({
    secret: Deno.env.get('CAKTO_WEBHOOK_SECRET') ?? '',
    rawBody,
    signature: req.headers.get('x-cakto-signature'),
    timestamp: req.headers.get('x-cakto-timestamp'),
    bodySecret: (body as { secret?: unknown })?.secret,
  })
  if (!verdict.ok) {
    console.warn('cakto_webhook_rejected', verdict.reason)
    return json(verdict.reason === 'no_secret' ? 503 : 401, { error: verdict.reason })
  }

  const event = String((body as { event?: unknown })?.event ?? '')
  if (!(HANDLED_EVENTS as readonly string[]).includes(event)) return json(200, { ok: true, ignored: event || 'unknown' })

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const products = {
    essencial: Deno.env.get('CAKTO_PRODUCT_ESSENCIAL'),
    pro: Deno.env.get('CAKTO_PRODUCT_PRO'),
    upgrade: Deno.env.get('CAKTO_PRODUCT_UPGRADE'),
  }
  const results: { order: string; status: string }[] = []
  for (const p of parsePurchases(body)) {
    const plan = planFor(p.productId, products)
    if (!plan) {
      results.push({ order: p.orderId, status: 'other_product' })
      continue
    }
    const { data, error } = await admin.rpc('followup_record_purchase', {
      p_order_id: p.orderId,
      p_event: p.event,
      p_email: p.email,
      p_plan: plan,
      p_name: p.name,
      p_phone: p.phone,
      p_product_id: p.productId,
      p_amount: p.amount,
      p_payment_method: p.paymentMethod,
      p_ref_id: p.refId,
    })
    if (error) {
      console.error('cakto_webhook_record_failed', { order: p.orderId, code: error.code })
      // 500 faz a Cakto mostrar falha; reenvie o evento pelo painel dela depois de corrigir.
      return json(500, { error: 'record_failed' })
    }
    results.push({ order: p.orderId, status: String(data) })
  }
  return json(200, { ok: true, results })
})
