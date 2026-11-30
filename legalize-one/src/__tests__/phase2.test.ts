import { describe, expect, it } from 'vitest'
import { brokerVCard } from '@/broker/vcard'
import type { BrokerProfile } from '@/broker/types'
import { qrMatrix, qrSvgPath } from '@/lib/qr'
import { parseVideoUrl } from '@/lib/video'

describe('vídeos dos anúncios', () => {
  it('aceita YouTube (watch, youtu.be, shorts) e Vimeo, sempre sem reprodução automática', () => {
    const yt = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
    expect(parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')?.embedUrl).toBe(yt)
    expect(parseVideoUrl('https://youtu.be/dQw4w9WgXcQ?si=abc')?.embedUrl).toBe(yt)
    expect(parseVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ')?.embedUrl).toBe(yt)
    expect(parseVideoUrl('https://vimeo.com/123456789')?.embedUrl).toBe('https://player.vimeo.com/video/123456789?dnt=1')
    expect(parseVideoUrl('https://vimeo.com/123456789/abcdef1234')?.embedUrl).toBe('https://player.vimeo.com/video/123456789?h=abcdef1234&dnt=1')
    for (const v of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://vimeo.com/123456789']) {
      expect(parseVideoUrl(v)?.embedUrl).not.toMatch(/autoplay/)
    }
  })

  it('recusa links de outros sites, sem https ou malformados', () => {
    for (const bad of ['http://youtube.com/watch?v=dQw4w9WgXcQ', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)',
      'https://youtube.com/watch?v=curto', 'https://vimeo.com/channels/staff', 'texto qualquer']) {
      expect(parseVideoUrl(bad)).toBeNull()
    }
  })
})

describe('QR Code', () => {
  it('gera a matriz localmente e um caminho SVG', () => {
    const m = qrMatrix('https://impulsigo.vercel.app/corretor/lucas-andrade-demo/imovel/casa')
    expect(m.length).toBeGreaterThanOrEqual(25)
    expect(m.every((row) => row.length === m.length)).toBe(true)
    expect(qrSvgPath(m)).toMatch(/^M\d+ \d+h1v1h-1z/)
  })
})

describe('cartão de visita (vCard)', () => {
  const profile = {
    brokerId: 'b', tenantId: 't', slug: 'ana-souza', isDemo: false, name: 'Ana Maria Souza', creci: '12345-F',
    photoUrl: null, coverUrl: null, logoUrl: null, professionalTitle: 'Corretora de imóveis', tagline: null, headline: null, bio: null,
    city: 'Natal', state: 'RN', yearsExperience: 5, specialties: [], regions: ['Ponta Negra', 'Capim Macio'], languages: [], highlights: [],
    whatsapp: '84999990000', phone: '(84) 3222-1000', email: 'ana@exemplo.com', instagramUrl: 'https://instagram.com/ana',
    accentColor: null, account: { kind: 'solo', slug: 'ana-souza', name: 'Ana Maria Souza', logoUrl: null, primaryColor: null, secondaryColor: null },
  } satisfies BrokerProfile
  it('tem nome, telefones com DDI, e-mail, link e CRECI', () => {
    const v = brokerVCard(profile, 'https://impulsigo.vercel.app/corretor/ana-souza/cartao')
    expect(v.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true)
    expect(v).toContain('N:Souza;Ana Maria;;;')
    expect(v).toContain('FN:Ana Maria Souza')
    expect(v).toContain('TEL;TYPE=CELL,VOICE:+5584999990000')
    expect(v).toContain('TEL;TYPE=WORK,VOICE:+558432221000')
    expect(v).toContain('EMAIL;TYPE=INTERNET:ana@exemplo.com')
    expect(v).toContain('URL:https://impulsigo.vercel.app/corretor/ana-souza/cartao')
    expect(v).toContain('NOTE:CRECI 12345-F\\nAtuação: Ponta Negra\\, Capim Macio')
    expect(v.trimEnd().endsWith('END:VCARD')).toBe(true)
    expect(v).not.toContain('ORG:')
  })
})
