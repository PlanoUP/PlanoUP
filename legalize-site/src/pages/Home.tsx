import { useEffect } from 'react'
import { FloatingWhatsApp, Footer, Header, useInView, WhatsAppLink } from '../components/Layout'
import { LeadForm } from '../components/LeadForm'
import { useProfile } from '../components/ProfileContext'
import { track } from '../lib/publicApi'
import { Authority } from '../sections/Authority'
import { Hero } from '../sections/Hero'
import { Journey } from '../sections/Journey'
import { Regions } from '../sections/Regions'
import { Showcase } from '../sections/Showcase'

function Contact() {
  const profile = useProfile()
  const [ref, seen] = useInView<HTMLDivElement>(0.2)
  const handle = profile.instagramUrl?.replace(/\/+$/, '').split('/').pop()
  return (
    <section className="contact-section" id="contato" aria-labelledby="contato-titulo">
      <div ref={ref} className={`wrap contact${seen ? ' is-in' : ''}`}>
        <div>
          <h2 id="contato-titulo">Vamos conversar sobre o seu próximo endereço.</h2>
          <p className="contact-lead">A Legalize responde pelo WhatsApp.</p>
          <ul className="channels">
            <li>
              <WhatsAppLink text="Olá! Vim pelo site da Legalize." className="">
                WhatsApp <small>Resposta mais rápida</small>
              </WhatsAppLink>
            </li>
            {profile.instagramUrl && (
              <li>
                <a href={profile.instagramUrl} target="_blank" rel="noreferrer">
                  Instagram <small>@{handle}</small>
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
          </ul>
        </div>
        <LeadForm />
      </div>
    </section>
  )
}

export default function Home() {
  const profile = useProfile()
  useEffect(() => {
    document.title = 'Legalize Soluções Imobiliárias · Casas e primeiro imóvel em São Gonçalo do Amarante/RN'
  }, [])
  useEffect(() => {
    track(profile.tenantId, 'page_view')
  }, [profile.tenantId])

  return (
    <>
      <Header overlay />
      <main>
        <Hero />
        <Regions />
        <Showcase />
        <Journey />
        <Authority />
        <Contact />
      </main>
      <Footer />
      <FloatingWhatsApp text="Olá! Vim pelo site da Legalize." />
    </>
  )
}
