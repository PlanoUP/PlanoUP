import type { BrokerProfile } from './types'

/** Escapa texto para vCard 3.0 (vírgula, ponto e vírgula, barra e quebra de linha). */
function esc(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

const digits = (v: string | null) => (v ?? '').replace(/\D/g, '')
const e164 = (v: string | null) => {
  const d = digits(v)
  if (!d) return ''
  return `+${d.startsWith('55') ? d : `55${d}`}`
}

/** Contato do corretor em vCard 3.0 (abre na agenda do iPhone e do Android). */
export function brokerVCard(profile: BrokerProfile, cardUrl: string): string {
  const parts = profile.name.trim().split(/\s+/)
  const last = parts.length > 1 ? parts[parts.length - 1] : ''
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0]
  const title = profile.professionalTitle || 'Corretor de imóveis'
  const notes = [profile.creci && (/^creci/i.test(profile.creci) ? profile.creci : `CRECI ${profile.creci}`), profile.regions.length ? `Atuação: ${profile.regions.join(', ')}` : '']
    .filter(Boolean)
    .join('\n')
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(profile.name.trim())}`,
    `TITLE:${esc(title)}`,
    profile.account.kind === 'agency' ? `ORG:${esc(profile.account.name)}` : '',
    profile.whatsapp ? `TEL;TYPE=CELL,VOICE:${e164(profile.whatsapp)}` : '',
    profile.phone && digits(profile.phone) !== digits(profile.whatsapp) ? `TEL;TYPE=WORK,VOICE:${e164(profile.phone)}` : '',
    profile.email ? `EMAIL;TYPE=INTERNET:${esc(profile.email)}` : '',
    `URL:${esc(cardUrl)}`,
    profile.instagramUrl ? `X-SOCIALPROFILE;TYPE=instagram:${esc(profile.instagramUrl)}` : '',
    profile.city ? `ADR;TYPE=WORK:;;;${esc(profile.city)};${esc(profile.state ?? '')};;Brasil` : '',
    notes ? `NOTE:${esc(notes)}` : '',
    'END:VCARD',
  ]
  return `${lines.filter(Boolean).join('\r\n')}\r\n`
}

export function vcardFileName(profile: Pick<BrokerProfile, 'slug'>): string {
  return `${profile.slug}.vcf`
}
