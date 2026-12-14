import { useEffect, useState } from 'react'
import { FloatingWhatsApp, Footer, Header, WhatsAppLink } from '../components/Layout'
import { LeadForm } from '../components/LeadForm'
import { useProfile } from '../components/ProfileContext'
import { PropertyCard } from '../components/PropertyCard'
import { Signature } from '../components/Signature'
import { SITE } from '../config'
import { loadProperties, track, type PublicProperty } from '../lib/publicApi'

function joinCities(list: string[]): string {
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`
}

export default function Home() {
  const profile = useProfile()
  const [properties, setProperties] = useState<PublicProperty[] | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    document.title = 'Legalize Soluções Imobiliárias · Casas e primeiro imóvel em São Gonçalo do Amarante/RN'
    loadProperties()
      .then((r) => setProperties(r.properties))
      .catch(() => {
        setProperties([])
        setLoadError(true)
      })
  }, [])

  useEffect(() => {
    track(profile.tenantId, 'page_view')
  }, [profile.tenantId])

  const tagline = profile.tagline.replace(/!+$/, '.')
  const specialties = profile.specialties.map((s) => s.toLowerCase())

  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="wrap">
            <div>
              <h1>{tagline}</h1>
              <p className="hero-lead">
                {specialties.length ? `${specialties.join(' e ').replace(/^./, (c) => c.toUpperCase())}` : 'Imóveis'} em {joinCities(profile.regions)}, com
                atendimento próximo e a documentação acompanhada do início ao fim.
              </p>
              <div className="hero-actions">
                <WhatsAppLink text="Olá! Vim pelo site da Legalize e quero ajuda para encontrar um imóvel.">Falar no WhatsApp</WhatsAppLink>
                <a className="btn btn-ghost" href="#imoveis">
                  Ver imóveis
                </a>
              </div>
            </div>
            <div className="places">
              <h2>Onde atuamos</h2>
              <ul>
                {profile.regions.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p>
                {profile.creci}, {profile.city}/{profile.state}
              </p>
            </div>
          </div>
        </section>

        <section className="section" id="imoveis" aria-labelledby="imoveis-titulo">
          <div className="wrap">
            <div className="section-head">
              <h2 id="imoveis-titulo">Imóveis</h2>
              {properties && properties.length > 0 && <p>Fale com a Legalize sobre qualquer um deles pelo WhatsApp ou peça uma visita.</p>}
            </div>
            {properties === null ? (
              <p className="muted">Carregando imóveis…</p>
            ) : properties.length > 0 ? (
              <div className="grid">
                {properties.map((p) => (
                  <PropertyCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <div className="soon">
                <div>
                  <h3>Novos imóveis em breve.</h3>
                  <p style={{ marginTop: 12 }}>
                    {loadError
                      ? 'Não conseguimos mostrar a vitrine agora. Conte o que você procura que a Legalize responde pelo WhatsApp.'
                      : 'A vitrine está sendo preparada. Conte o que você procura, e a Legalize avisa quando aparecer um imóvel do seu jeito.'}
                  </p>
                </div>
                <a className="btn" href="#contato">
                  Dizer o que procuro
                </a>
              </div>
            )}
          </div>
        </section>

        <section className="section section-mist" id="sobre" aria-labelledby="sobre-titulo">
          <div className="wrap about">
            <div className="about-photo">
              <img src="/foto-ceo.webp" alt={`${SITE.ceoName}, ${SITE.ceoRole}`} width="640" height="640" loading="lazy" />
            </div>
            <div className="about-text">
              <h2 id="sobre-titulo" className="h2">
                Há mais de {SITE.yearsInMarket} anos realizando o sonho da casa própria.
              </h2>
              <p>
                Na Legalize, cada negociação é acompanhada de perto: da primeira conversa à entrega das chaves, com cuidado com a documentação em
                cada etapa. Foi assim que a Legalize já entregou mais de {SITE.dreamsDelivered} sonhos.
              </p>
              <div className="figures">
                <div>
                  <strong>+{SITE.yearsInMarket}</strong>
                  <span>anos no mercado</span>
                </div>
                <div>
                  <strong>{SITE.dreamsDelivered}+</strong>
                  <span>sonhos entregues</span>
                </div>
              </div>
              <Signature />
            </div>
          </div>
        </section>

        <section className="section" id="contato" aria-labelledby="contato-titulo">
          <div className="wrap contact">
            <div>
              <h2 id="contato-titulo" className="h2">
                Conte o que você procura.
              </h2>
              <p style={{ marginTop: 16, fontSize: 18, maxWidth: '44ch' }}>Responda em um minuto. A Legalize retorna pelo WhatsApp.</p>
              <ul className="channels">
                <li>
                  <WhatsAppLink text="Olá! Vim pelo site da Legalize." className="">
                    WhatsApp <small>Resposta mais rápida</small>
                  </WhatsAppLink>
                </li>
                {profile.instagramUrl && (
                  <li>
                    <a href={profile.instagramUrl} target="_blank" rel="noreferrer">
                      Instagram <small>@{profile.instagramUrl.replace(/\/+$/, '').split('/').pop()}</small>
                    </a>
                  </li>
                )}
                {profile.email && (
                  <li>
                    <a href={`mailto:${profile.email}`}>
                      E-mail <small>{profile.email}</small>
                    </a>
                  </li>
                )}
                <li>
                  <span>
                    Atendimento <small>{joinCities(profile.regions)}</small>
                  </span>
                </li>
              </ul>
            </div>
            <LeadForm />
          </div>
        </section>
      </main>
      <Footer />
      <FloatingWhatsApp text="Olá! Vim pelo site da Legalize." />
    </>
  )
}
