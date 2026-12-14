import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { SITE } from '../config'
import { whatsappUrl } from '../lib/format'
import { track } from '../lib/publicApi'
import { useProfile } from './ProfileContext'
import { useSiteData } from './SiteData'

export function WhatsAppLink({ text, className = 'btn btn-wa', children, propertyId = null }: { text: string; className?: string; children: ReactNode; propertyId?: string | null }) {
  const profile = useProfile()
  return (
    <a className={className} href={whatsappUrl(profile.whatsapp, text)} target="_blank" rel="noreferrer" onClick={() => track(profile.tenantId, 'whatsapp_click', propertyId)}>
      {children}
    </a>
  )
}

const NAV = [
  { to: '/imoveis', label: 'Imóveis' },
  { to: '/#regioes', label: 'Regiões' },
  { to: '/#como-funciona', label: 'Como funciona' },
  { to: '/#sobre', label: 'Sobre' },
  { to: '/#contato', label: 'Contato' },
]

/**
 * Cabeçalho. `overlay`: começa transparente sobre a abertura (logo branca) e fica sólido ao rolar.
 * No celular, o menu abre em tela cheia.
 */
export function Header({ overlay = false }: { overlay?: boolean }) {
  const [solid, setSolid] = useState(!overlay)
  const [open, setOpen] = useState(false)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!overlay) return
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [overlay])

  useEffect(() => setOpen(false), [pathname, hash])
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open)
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const light = !solid && !open
  return (
    <header className={`top${light ? ' top-light' : ' top-solid'}${overlay ? ' top-overlay' : ''}`}>
      <div className="wrap top-row">
        <Link to="/" className="top-logo" aria-label="Legalize Soluções Imobiliárias, início">
          <img src={light ? '/logo-branca.png' : '/logo-escura.png'} alt="Legalize Soluções Imobiliárias" width="240" height="70" />
        </Link>
        <nav className="top-nav" aria-label="Seções">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
        <WhatsAppLink text="Olá! Vim pelo site da Legalize." className="btn btn-small top-cta">
          Fale conosco
        </WhatsAppLink>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((v) => !v)}>
          <span className="sr-only">{open ? 'Fechar menu' : 'Abrir menu'}</span>
          <span className="menu-icon" aria-hidden="true" />
        </button>
      </div>
      <div id="menu" className={`menu${open ? ' is-open' : ''}`} hidden={!open}>
        <nav aria-label="Menu" className="wrap">
          {NAV.map((n, i) => (
            <Link key={n.to} to={n.to} style={{ transitionDelay: `${60 + i * 50}ms` }}>
              {n.label}
            </Link>
          ))}
          <WhatsAppLink text="Olá! Vim pelo site da Legalize." className="btn btn-wa menu-wa">
            Falar no WhatsApp
          </WhatsAppLink>
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  const profile = useProfile()
  const { regionPhotos } = useSiteData()
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div>
          <img src="/logo-branca.png" alt="Legalize Soluções Imobiliárias" width="186" height="54" loading="lazy" />
          <p className="foot-line">
            {SITE.legalName}
            <br />
            {profile.creci}
            <br />
            {profile.city}/{profile.state}
          </p>
        </div>
        <div className="foot-links">
          {profile.instagramUrl && (
            <a href={profile.instagramUrl} target="_blank" rel="noreferrer">
              Instagram
            </a>
          )}
          <Link to="/imoveis">Imóveis</Link>
          <Link to="/gerente">Área do gerente</Link>
          <span>© {new Date().getFullYear()} {SITE.brand}</span>
        </div>
      </div>
      {regionPhotos.length > 0 && (
        <div className="wrap foot-credits">
          Fotos das cidades:{' '}
          {regionPhotos.map((p, i) => (
            <span key={p.id}>
              {i > 0 && '; '}
              <a href={p.page} target="_blank" rel="noreferrer">
                {p.place}
              </a>{' '}
              por {p.author} ({p.license})
            </span>
          ))}
          , via Wikimedia Commons.
        </div>
      )}
    </footer>
  )
}

export function FloatingWhatsApp({ text, propertyId = null }: { text: string; propertyId?: string | null }) {
  return (
    <WhatsAppLink text={text} className="btn btn-wa wa-float" propertyId={propertyId}>
      Falar no WhatsApp
    </WhatsAppLink>
  )
}

/** Marca o elemento como visível quando entra na tela (uma vez): base das revelações da página. */
export function useInView<T extends Element>(threshold = 0.25) {
  const [el, setEl] = useState<T | null>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) return setSeen(true)
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [el, seen, threshold])
  return [setEl, seen] as const
}
