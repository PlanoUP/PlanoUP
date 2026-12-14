import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { SITE } from '../config'
import { whatsappUrl } from '../lib/format'
import { track } from '../lib/publicApi'
import { useProfile } from './ProfileContext'

export function WhatsAppLink({ text, className = 'btn btn-wa', children, propertyId = null }: { text: string; className?: string; children: ReactNode; propertyId?: string | null }) {
  const profile = useProfile()
  return (
    <a className={className} href={whatsappUrl(profile.whatsapp, text)} target="_blank" rel="noreferrer" onClick={() => track(profile.tenantId, 'whatsapp_click', propertyId)}>
      {children}
    </a>
  )
}

export function Header() {
  return (
    <header className="top">
      <div className="wrap">
        <Link to="/" className="top-logo" aria-label="Legalize Soluções Imobiliárias, início">
          <img src="/logo-escura.png" alt="Legalize Soluções Imobiliárias" width="240" height="70" />
        </Link>
        <nav className="top-nav" aria-label="Seções">
          <Link to="/#imoveis">Imóveis</Link>
          <Link to="/#sobre">Sobre</Link>
          <Link to="/#contato">Contato</Link>
        </nav>
        <WhatsAppLink text="Olá! Vim pelo site da Legalize." className="btn btn-wa btn-small">
          WhatsApp
        </WhatsAppLink>
      </div>
    </header>
  )
}

export function Footer() {
  const profile = useProfile()
  return (
    <footer className="foot">
      <div className="wrap">
        <div>
          <img src="/logo-branca.png" alt="Legalize Soluções Imobiliárias" width="186" height="54" loading="lazy" />
          <p style={{ marginTop: 16 }}>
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
          <Link to="/gerente">Área do gerente</Link>
          <span>© {new Date().getFullYear()} {SITE.brand}</span>
        </div>
      </div>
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
