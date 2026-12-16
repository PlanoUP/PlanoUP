import { BedDouble, Bath, Car, ChevronLeft, House, MessageCircle, Ruler, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Mark } from '../components/Brand.tsx'
import { Photo } from '../components/ui.tsx'
import { brl, formatPhone, normalizePhone, TYPE_LABEL, waLink } from '../lib/followup.ts'
import { demoSource, publicSource, type SiteBroker, type SiteProperty, type SiteSource } from './sources.ts'
import './site.css'

export function PublicSite() {
  const { slug = '' } = useParams()
  const source = useMemo(() => publicSource(slug.toLowerCase()), [slug])
  return <BrokerSite source={source} />
}

export function ExampleSite() {
  const source = useMemo(() => demoSource(), [])
  return <BrokerSite source={source} />
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

function BrokerSite({ source }: { source: SiteSource }) {
  const [data, setData] = useState<{ broker: SiteBroker; properties: SiteProperty[] } | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()
  const openId = params.get('imovel')

  useEffect(() => {
    let alive = true
    source
      .load()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Não foi possível abrir o site.'))
    return () => {
      alive = false
    }
  }, [source])

  useEffect(() => {
    if (data?.broker) document.title = `${data.broker.name} · Imóveis${data.broker.city ? ` em ${data.broker.city}` : ''}`
  }, [data])

  if (error)
    return (
      <div className="bs-empty">
        <p>{error}</p>
      </div>
    )
  if (data === undefined)
    return (
      <div className="bs-empty">
        <span className="spinner" aria-hidden="true" /> Carregando…
      </div>
    )
  if (data === null)
    return (
      <div className="bs-empty">
        <h1>Site não encontrado</h1>
        <p>O endereço pode estar errado ou o site foi tirado do ar.</p>
      </div>
    )

  const { broker, properties } = data
  const open = properties.find((p) => p.id === openId) ?? null
  const setOpen = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('imovel', id)
    else next.delete('imovel')
    setParams(next, { replace: !id })
  }
  const wa = (text: string) => (broker.whatsapp ? waLink(broker.whatsapp, text) : null)

  return (
    <div className="bs">
      {source.demo && (
        <div className="bs-demo">
          Site de exemplo com dados fictícios. <Link to="/#planos">Quero o meu</Link>
        </div>
      )}
      <header className="bs-hero">
        <div className="bs-wrap bs-hero-in">
          <span className="bs-avatar">{broker.photo ? <img src={broker.photo} alt="" /> : initials(broker.name)}</span>
          <div>
            <h1>{broker.name}</h1>
            <p className="bs-role">
              Corretor(a) de imóveis{broker.creci ? ` · CRECI ${broker.creci}` : ''}
              {broker.city ? ` · ${broker.city}` : ''}
            </p>
            {broker.headline && <p className="bs-headline">{broker.headline}</p>}
          </div>
          <div className="bs-hero-actions">
            {wa('Olá! Vi seu site e quero falar sobre imóveis.') ? (
              <a className="bs-btn bs-btn-wa" href={wa('Olá! Vi seu site e quero falar sobre imóveis.')!} target="_blank" rel="noreferrer">
                <MessageCircle size={19} aria-hidden="true" /> Falar no WhatsApp
              </a>
            ) : (
              <a className="bs-btn bs-btn-wa" href="#contato">
                <MessageCircle size={19} aria-hidden="true" /> Falar comigo
              </a>
            )}
            <a className="bs-btn bs-btn-ghost" href="#imoveis">
              Ver imóveis ({properties.length})
            </a>
          </div>
        </div>
      </header>

      {broker.bio && (
        <section className="bs-wrap bs-bio">
          <p>{broker.bio}</p>
        </section>
      )}

      <section id="imoveis" className="bs-wrap bs-list" aria-labelledby="imoveis-t">
        <h2 id="imoveis-t">Imóveis disponíveis</h2>
        {properties.length === 0 ? (
          <p className="bs-muted">Nenhum imóvel publicado agora. Deixe seu contato abaixo e receba as novidades.</p>
        ) : (
          <ul className="bs-grid">
            {properties.map((p) => (
              <li key={p.id}>
                <button type="button" className="bs-card" onClick={() => setOpen(p.id)}>
                  <span className="bs-cover">
                    {p.photos[0] ? (
                      <Photo src={p.photos[0].thumb} alt="" loading="lazy" />
                    ) : (
                      <span className="bs-cover-blank">
                        <House size={30} aria-hidden="true" />
                      </span>
                    )}
                    <span className="bs-purpose">{p.purpose === 'aluguel' ? 'Aluguel' : 'Venda'}</span>
                  </span>
                  <span className="bs-card-body">
                    <span className="bs-price">{p.price ? brl(p.price) : 'Valor sob consulta'}</span>
                    <span className="bs-title">{p.title}</span>
                    <span className="bs-place">{[p.neighborhood, p.city].filter(Boolean).join(', ') || TYPE_LABEL[p.type]}</span>
                    <Facts p={p} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="contato" className="bs-wrap bs-contact" aria-labelledby="contato-t">
        <h2 id="contato-t">Não achou o que procura?</h2>
        <p className="bs-muted">Conte o que você quer. Eu te chamo no WhatsApp com as opções.</p>
        <LeadForm source={source} property={null} />
      </section>

      <footer className="bs-foot">
        <div className="bs-wrap">
          <span>
            {broker.name}
            {broker.creci ? ` · CRECI ${broker.creci}` : ''}
          </span>
          <Link to="/" className="bs-made">
            <Mark size={18} /> Feito com Follow-up do Corretor
          </Link>
        </div>
      </footer>

      {open && <PropertyView p={open} source={source} wa={wa} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Facts({ p }: { p: SiteProperty }) {
  return (
    <span className="bs-facts">
      {p.bedrooms > 0 && (
        <span>
          <BedDouble size={15} aria-hidden="true" /> {p.bedrooms} {p.bedrooms === 1 ? 'quarto' : 'quartos'}
        </span>
      )}
      {p.bathrooms > 0 && (
        <span>
          <Bath size={15} aria-hidden="true" /> {p.bathrooms}
        </span>
      )}
      {p.parking > 0 && (
        <span>
          <Car size={15} aria-hidden="true" /> {p.parking}
        </span>
      )}
      {p.area ? (
        <span>
          <Ruler size={15} aria-hidden="true" /> {p.area} m²
        </span>
      ) : null}
    </span>
  )
}

function PropertyView({ p, source, wa, onClose }: { p: SiteProperty; source: SiteSource; wa: (t: string) => string | null; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.documentElement.classList.add('sheet-open')
    window.scrollTo({ top: window.scrollY })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('sheet-open')
    }
  }, [onClose])
  const waHref = wa(`Olá! Tenho interesse no imóvel "${p.title}"${p.price ? ` (${brl(p.price)})` : ''}. Ainda está disponível?`)
  return (
    <div className="bs-modal" role="dialog" aria-modal="true" aria-labelledby="bs-prop-t">
      <div className="bs-modal-top">
        <button type="button" className="bs-back" onClick={onClose}>
          <ChevronLeft size={20} aria-hidden="true" /> Imóveis
        </button>
        <button type="button" className="bs-x" onClick={onClose} aria-label="Fechar">
          <X size={22} />
        </button>
      </div>
      <div className="bs-modal-body">
        {p.photos.length > 0 && (
          <div className="bs-gallery" aria-label="Fotos">
            {p.photos.map((ph, i) => (
              <Photo key={ph.full} src={ph.full} alt={`${p.title}, foto ${i + 1} de ${p.photos.length}`} loading={i < 2 ? 'eager' : 'lazy'} />
            ))}
          </div>
        )}
        <div className="bs-wrap bs-detail">
          <p className="bs-price bs-price-big">{p.price ? brl(p.price) : 'Valor sob consulta'}</p>
          <h2 id="bs-prop-t">{p.title}</h2>
          <p className="bs-place">
            {TYPE_LABEL[p.type] ?? 'Imóvel'} para {p.purpose === 'aluguel' ? 'alugar' : 'comprar'}
            {[p.neighborhood, p.city].filter(Boolean).length ? ` · ${[p.neighborhood, p.city].filter(Boolean).join(', ')}` : ''}
          </p>
          <Facts p={p} />
          {p.description && <p className="bs-desc">{p.description}</p>}
          {waHref && (
            <a className="bs-btn bs-btn-wa bs-btn-block" href={waHref} target="_blank" rel="noreferrer">
              <MessageCircle size={19} aria-hidden="true" /> Perguntar no WhatsApp
            </a>
          )}
          <h3>Quero saber mais</h3>
          <LeadForm source={source} property={p} />
        </div>
      </div>
    </div>
  )
}

function LeadForm({ source, property }: { source: SiteSource; property: SiteProperty | null }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(property ? `Tenho interesse no imóvel "${property.title}".` : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const p = normalizePhone(phone)
    if (name.trim().length < 2) return setError('Digite seu nome.')
    if (!p) return setError('Digite seu WhatsApp com DDD.')
    setError('')
    setBusy(true)
    try {
      await source.sendLead({ propertyId: property && !source.demo ? property.id : null, name: name.trim(), phone: p, message: message.trim() })
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar agora.')
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <div className="bs-sent" role="status">
        <strong>Recebi seu contato!</strong> Vou te chamar no WhatsApp {formatPhone(phone)} em breve.
        {source.demo && <span className="bs-muted"> (No site de exemplo nada é enviado. No site real, o contato cai direto no funil do corretor.)</span>}
      </div>
    )
  return (
    <form className="bs-form" onSubmit={(e) => void submit(e)} noValidate>
      <label>
        <span>Seu nome</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
      </label>
      <label>
        <span>WhatsApp</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-0000" required />
      </label>
      <label className="bs-form-full">
        <span>Mensagem (opcional)</span>
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} />
      </label>
      {error && <p className="bs-error bs-form-full">{error}</p>}
      <button className="bs-btn bs-btn-main bs-form-full" disabled={busy}>
        {busy ? 'Enviando…' : 'Quero ser chamado'}
      </button>
      <p className="bs-legal bs-form-full">Seus dados vão só para este corretor, para ele falar com você.</p>
    </form>
  )
}
