import { CHECKOUT_LINKS } from './checkout-links.ts'

/** Dados públicos do produto. Valores vêm das variáveis do projeto na Vercel (ver .env.example). */
const env = (k: string) => ((import.meta.env[k] as string | undefined) ?? '').trim()

export const PRODUCT = {
  name: 'Follow-up do Corretor',
  price: 97,
  pricePro: 197,
  priceUpgrade: 100,
  /** Links das ofertas na Cakto (pay.cakto.com.br/...): Essencial, Pro e upgrade Essencial → Pro. */
  checkoutUrl: env('VITE_CHECKOUT_URL_ESSENCIAL') || env('VITE_CHECKOUT_URL') || CHECKOUT_LINKS.essencial.trim(),
  checkoutPro: env('VITE_CHECKOUT_URL_PRO') || CHECKOUT_LINKS.pro.trim(),
  checkoutUpgrade: env('VITE_CHECKOUT_URL_UPGRADE') || CHECKOUT_LINKS.upgrade.trim(),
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
const checkoutUrlOf = (plan: PlanId) =>
  plan === 'pro' ? PRODUCT.checkoutPro : plan === 'upgrade' ? PRODUCT.checkoutUpgrade : PRODUCT.checkoutUrl

/** Só aceita link https da Cakto; qualquer outra coisa conta como "sem link". */
function validCheckout(url: string): URL | null {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && /(^|\.)cakto\.com\.br$/i.test(u.hostname) ? u : null
  } catch {
    return null
  }
}

/** A venda daquele plano está aberta (há link da Cakto configurado). */
export const salesOpen = (plan: PlanId) => validCheckout(checkoutUrlOf(plan)) !== null
/** Alguma oferta está à venda: só então a página cita a Cakto como forma de pagamento. */
export const anySalesOpen = () => salesOpen('essencial') || salesOpen('pro')

/** Link de compra do plano na Cakto, levando as UTMs da visita. Sem link configurado: null (o botão vira "em breve"). */
export function checkoutHref(plan: PlanId, search = ''): string | null {
  const u = validCheckout(checkoutUrlOf(plan))
  if (!u) return null
  new URLSearchParams(search).forEach((v, k) => {
    if (/^(utm_[a-z]+|src|sck|xcod|fbclid|gclid)$/i.test(k) && !u.searchParams.has(k)) u.searchParams.set(k, v)
  })
  return u.toString()
}
export const supportPhoneLabel = (() => {
  const d = PRODUCT.supportWhatsapp.replace(/^55/, '')
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : PRODUCT.supportWhatsapp
})()
