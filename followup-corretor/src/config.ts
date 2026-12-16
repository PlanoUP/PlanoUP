/** Dados públicos do produto. Valores vêm das variáveis do projeto na Vercel (ver .env.example). */
const env = (k: string) => ((import.meta.env[k] as string | undefined) ?? '').trim()

export const PRODUCT = {
  name: 'Follow-up do Corretor',
  price: 97,
  /** Link da oferta na Cakto (pay.cakto.com.br/...). */
  checkoutUrl: env('VITE_CHECKOUT_URL'),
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

export function supportLink(text = 'Olá! Preciso de ajuda com o Follow-up do Corretor.'): string {
  return `https://wa.me/${PRODUCT.supportWhatsapp}?text=${encodeURIComponent(text)}`
}
export const supportPhoneLabel = (() => {
  const d = PRODUCT.supportWhatsapp.replace(/^55/, '')
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : PRODUCT.supportWhatsapp
})()
