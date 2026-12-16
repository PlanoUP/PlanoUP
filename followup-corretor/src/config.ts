/** Dados públicos do produto. Valores vêm das variáveis do projeto na Vercel (ver .env.example). */
const env = (k: string) => ((import.meta.env[k] as string | undefined) ?? '').trim()

export const PRODUCT = {
  name: 'Follow-up do Corretor',
  price: 97,
  pricePro: 197,
  priceUpgrade: 100,
  /** Links das ofertas na Cakto (pay.cakto.com.br/...): Essencial, Pro e upgrade Essencial → Pro. */
  checkoutUrl: env('VITE_CHECKOUT_URL_ESSENCIAL') || env('VITE_CHECKOUT_URL'),
  checkoutPro: env('VITE_CHECKOUT_URL_PRO'),
  checkoutUpgrade: env('VITE_CHECKOUT_URL_UPGRADE'),
  /** ID do pixel da Utmify. */
  utmifyPixelId: env('VITE_UTMIFY_PIXEL_ID'),
  /** WhatsApp de suporte, só números com DDI (ex.: 5584999990000). */
  supportWhatsapp: env('VITE_SUPPORT_WHATSAPP') || '5584999588850',
  supportEmail: env('VITE_SUPPORT_EMAIL'),
  /** Parcelas máximas no cartão, como configurado na Cakto (ex.: 12). Vazio: não cita parcelamento. */
  installments: env('VITE_PARCELAS'),
  /** Responsável pela venda (nome ou razão social) e CPF/CNPJ, como devem aparecer no rodapé. */
  ownerName: env('VITE_RESPONSAVEL_NOME'),
  ownerDoc: env('VITE_RESPONSAVEL_DOC'),
  brand: 'ImpulsiGo',
}

export function supportLink(text = 'Olá! Preciso de ajuda com o Follow-up do Corretor.', pro = false): string {
  const msg = pro ? `[Cliente Pro] ${text}` : text
  return `https://wa.me/${PRODUCT.supportWhatsapp}?text=${encodeURIComponent(msg)}`
}

export type PlanId = 'essencial' | 'pro' | 'upgrade'
/** Link de compra do plano, levando as UTMs da visita. Sem link configurado: WhatsApp de vendas. */
export function checkoutHref(plan: PlanId, search = ''): { href: string; external: boolean } {
  const url = plan === 'pro' ? PRODUCT.checkoutPro : plan === 'upgrade' ? PRODUCT.checkoutUpgrade : PRODUCT.checkoutUrl
  const label = plan === 'pro' ? `o plano Pro (R$ ${PRODUCT.pricePro})` : plan === 'upgrade' ? `o upgrade para o Pro (R$ ${PRODUCT.priceUpgrade})` : `o plano Essencial (R$ ${PRODUCT.price})`
  if (!url) return { href: supportLink(`Olá! Quero comprar ${label} do Follow-up do Corretor.`), external: true }
  try {
    const u = new URL(url)
    new URLSearchParams(search).forEach((v, k) => {
      if (/^(utm_[a-z]+|src|sck|xcod|fbclid|gclid)$/i.test(k) && !u.searchParams.has(k)) u.searchParams.set(k, v)
    })
    return { href: u.toString(), external: false }
  } catch {
    return { href: url, external: false }
  }
}
export const supportPhoneLabel = (() => {
  const d = PRODUCT.supportWhatsapp.replace(/^55/, '')
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : PRODUCT.supportWhatsapp
})()
