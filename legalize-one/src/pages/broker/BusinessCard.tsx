import { ArrowRight, Building2, Contact, Mail, MapPin, Phone, QrCode, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BrokerAvatar } from '@/broker/BrokerAvatar'
import { InstagramIcon } from '@/broker/icons'
import { ACCENT_COLORS } from '@/broker/profile'
import { shareLink } from '@/broker/share'
import { brokerVCard, vcardFileName } from '@/broker/vcard'
import { PageViewTracker } from '@/components/layout/PageViewTracker'
import { QrPanel } from '@/components/ui/QrPanel'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { platform } from '@/config/site'
import { usePageTitle } from '@/hooks/usePageTitle'
import { whatsappLink } from '@/lib/whatsapp'
import { useTenant } from '@/tenant/store'
import { formatPhoneBR } from '@/utils/format'

/**
 * Cartão de visita digital (`/corretor/:slug/cartao`): página compacta para o celular, com os dados que o
 * corretor já cadastrou no perfil. Salvar contato (vCard), compartilhar e QR Code — tudo gerado no navegador.
 */
export default function BusinessCard() {
  const broker = useTenant().broker
  usePageTitle(broker ? `${broker.name} · Cartão digital` : 'Cartão digital')
  const [showQr, setShowQr] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(null), 3500)
    return () => window.clearTimeout(t)
  }, [notice])

  if (!broker) return null
  const cardUrl = `${window.location.origin}/corretor/${broker.slug}/cartao`
  const accent = broker.accentColor ? ACCENT_COLORS[broker.accentColor].hex : ACCENT_COLORS.navy.hex
  const title = broker.professionalTitle || 'Corretor de imóveis'
  const demo = broker.isDemo
  const phone = broker.phone || broker.whatsapp
  const place = broker.regions.length ? broker.regions.slice(0, 3).join(' · ') : [broker.city, broker.state].filter(Boolean).join('/')

  function saveContact() {
    if (!broker) return
    const blob = new Blob([brokerVCard(broker, cardUrl)], { type: 'text/vcard;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = vcardFileName(broker)
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function share() {
    if (!broker) return
    const r = await shareLink({ title: `${broker.name} · ${title}`, text: 'Meu cartão de visita digital', url: cardUrl })
    if (r === 'copied') setNotice('Link do cartão copiado.')
  }

  const demoNote = () => setNotice('Demonstração: no cartão de um corretor real, este botão liga ou abre a conversa.')
  const base = 'flex min-h-14 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold shadow-card transition active:scale-[0.99]'
  const action = `${base} bg-white text-navy-950 ring-1 ring-navy-950/6`

  return (
    <div className="min-h-dvh bg-sand pb-[env(safe-area-inset-bottom)]">
      <PageViewTracker />
      {demo && (
        <p className="bg-amber-100 px-4 py-2 text-center text-[13px] font-semibold text-amber-900">
          Cartão de demonstração: corretor e contatos fictícios.
        </p>
      )}
      <main className="mx-auto max-w-[440px] px-4 pt-6 pb-10">
        <section className="overflow-hidden rounded-[28px] text-white shadow-float" style={{ backgroundColor: accent }}>
          <div className="flex flex-col items-center px-6 pt-8 pb-7 text-center">
            <BrokerAvatar name={broker.name} photoUrl={broker.photoUrl} className="size-28 text-[30px] ring-4 ring-white/20" />
            {broker.logoUrl && <img src={broker.logoUrl} alt="" className="mt-4 h-8 w-auto max-w-[160px] object-contain" />}
            <h1 className="mt-4 font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">{broker.name}</h1>
            <p className="mt-1 text-[15px] text-white/80">{title}</p>
            {broker.creci && (
              <p className="mt-2 rounded-full bg-white/12 px-3 py-1 text-[12.5px] font-semibold tracking-[0.04em]">
                {/^creci/i.test(broker.creci) ? broker.creci : `CRECI ${broker.creci}`}
              </p>
            )}
            {place && (
              <p className="mt-3 text-[14px] leading-relaxed text-white/80">
                <MapPin className="mr-1 inline size-4 -translate-y-px" aria-hidden="true" />
                {place}
              </p>
            )}
            {broker.account.kind === 'agency' && (
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-white/70">
                <Building2 className="size-4" aria-hidden="true" /> {broker.account.name}
              </p>
            )}
          </div>
        </section>

        <nav aria-label="Contato" className="mt-5 grid gap-2.5">
          {(broker.whatsapp || demo) && (
            <a
              href={demo ? '#' : whatsappLink(`Olá, ${broker.name.split(' ')[0]}! Peguei seu cartão digital.`)}
              onClick={demo ? (e) => (e.preventDefault(), demoNote()) : undefined}
              target={demo ? undefined : '_blank'}
              rel="noreferrer"
              className={`${base} bg-[#128c4a] text-white`}
            >
              <WhatsAppIcon className="size-5" /> Conversar no WhatsApp
            </a>
          )}
          {phone && (
            <a href={demo ? '#' : `tel:+55${phone.replace(/\D/g, '').replace(/^55/, '')}`} onClick={demo ? (e) => (e.preventDefault(), demoNote()) : undefined} className={action}>
              <Phone className="size-5 text-slate" aria-hidden="true" /> Ligar · {formatPhoneBR(phone)}
            </a>
          )}
          {broker.email && (
            <a href={demo ? '#' : `mailto:${broker.email}`} onClick={demo ? (e) => (e.preventDefault(), demoNote()) : undefined} className={action}>
              <Mail className="size-5 text-slate" aria-hidden="true" /> <span className="min-w-0 truncate">{broker.email}</span>
            </a>
          )}
          {broker.instagramUrl && (
            <a href={broker.instagramUrl} target="_blank" rel="noreferrer" className={action}>
              <InstagramIcon className="size-5 text-slate" /> Instagram
            </a>
          )}
          <Link to={`/corretor/${broker.slug}`} className={`${action} justify-between`}>
            <span className="flex items-center gap-3">
              <Building2 className="size-5 text-slate" aria-hidden="true" /> Ver meus imóveis
            </span>
            <ArrowRight className="size-4 text-slate" aria-hidden="true" />
          </Link>
        </nav>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={saveContact} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy-950 px-4 text-[14.5px] font-semibold text-white">
            <Contact className="size-4" aria-hidden="true" /> Salvar contato
          </button>
          <button type="button" onClick={() => void share()} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-semibold text-navy-950 ring-1 ring-navy-950/10">
            <Share2 className="size-4" aria-hidden="true" /> Compartilhar
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-navy-950/6">
          {showQr ? (
            <QrPanel url={cardUrl} title={`Cartão digital de ${broker.name}`} fileName={`cartao-${broker.slug}.png`} />
          ) : (
            <button type="button" onClick={() => setShowQr(true)} className="flex w-full min-h-11 items-center justify-center gap-2 text-[14.5px] font-semibold text-navy-950">
              <QrCode className="size-5" aria-hidden="true" /> Mostrar QR Code do cartão
            </button>
          )}
        </div>

        <p className="mt-8 text-center text-[12px] text-slate">
          Cartão digital · {broker.account.kind === 'agency' ? broker.account.name : platform.name}
        </p>
      </main>
      {notice && (
        <p role="status" className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-2xl bg-navy-950 px-4 py-3 text-center text-[14px] text-white shadow-float">
          {notice}
        </p>
      )}
    </div>
  )
}
