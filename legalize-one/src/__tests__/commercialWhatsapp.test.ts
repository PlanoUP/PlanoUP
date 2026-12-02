import { describe, expect, it } from 'vitest'
import { COMMERCIAL_WHATSAPP, commercialWhatsappUrl } from '@/marketing/offer'

describe('WhatsApp comercial da Impulsigo', () => {
  it('número com DDI 55, DDD 84 e celular de 9 dígitos', () => {
    expect(COMMERCIAL_WHATSAPP).toMatch(/^5584\d{9}$/)
  })
  it('link abre a conversa com a mensagem e o plano escolhido', () => {
    const url = new URL(commercialWhatsappUrl('Impulsigo Pro', 'Ana')!)
    expect(url.origin + url.pathname).toBe('https://wa.me/5584999588850')
    expect(url.searchParams.get('text')).toBe('Olá! Vim pelo site da Impulsigo. Sou Ana. Tenho interesse no Impulsigo Pro.')
  })
  it('sem plano, mensagem genérica', () => {
    expect(new URL(commercialWhatsappUrl()!).searchParams.get('text')).toContain('Quero saber mais sobre o Impulsigo Corretor')
  })
})
