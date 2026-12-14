import { useRef } from 'react'
import { Link } from 'react-router'
import { useSiteData } from '../components/SiteData'
import { WishForm } from '../components/WishForm'
import { brl, propertyFacts, TYPE_LABELS } from '../lib/format'

/** Vitrine: carrossel de fotos grandes. Sem imóvel publicado, vira o convite de atendimento personalizado. */
export function Showcase() {
  const { properties, loadError } = useSiteData()
  const track = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => {
    const el = track.current
    if (!el) return
    const card = el.firstElementChild as HTMLElement | null
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? el.clientWidth) + 24), behavior: 'smooth' })
  }

  if (properties && properties.length === 0) {
    return (
      <section className="wish-section" id="imoveis" aria-labelledby="imoveis-titulo">
        <div className="wrap wish-grid">
          <div>
            <h2 id="imoveis-titulo">Diga o que você procura. A Legalize encontra.</h2>
            <p className="wish-lead">
              {loadError
                ? 'A vitrine não carregou agora. Conte o que você procura e a resposta chega pelo WhatsApp.'
                : 'A nova vitrine de imóveis está sendo preparada. Enquanto isso, a busca é feita para você: conte o que precisa e receba as opções pelo WhatsApp.'}
            </p>
            <ul className="wish-points">
              <li>Busca nas cidades em que a Legalize atua</li>
              <li>Orientação sobre financiamento</li>
              <li>Documentação acompanhada até a chave</li>
            </ul>
          </div>
          <WishForm />
        </div>
      </section>
    )
  }

  return (
    <section className="showcase" id="imoveis" aria-labelledby="imoveis-titulo">
      <div className="wrap showcase-head">
        <h2 id="imoveis-titulo">Imóveis em destaque</h2>
        <div className="showcase-nav">
          <Link className="link-arrow" to="/imoveis">
            Ver todos
          </Link>
          <button type="button" className="round-btn" onClick={() => scroll(-1)} aria-label="Imóveis anteriores">
            ‹
          </button>
          <button type="button" className="round-btn" onClick={() => scroll(1)} aria-label="Próximos imóveis">
            ›
          </button>
        </div>
      </div>
      {properties === null ? (
        <p className="wrap muted">Carregando imóveis…</p>
      ) : (
        <div className="showcase-track" ref={track}>
          {properties.slice(0, 12).map((p) => (
            <Link key={p.id} to={`/imovel/${p.slug}`} className="slide">
              <span className="slide-photo">{p.cover ? <img src={p.cover} alt={p.title} loading="lazy" /> : null}</span>
              <span className="slide-info">
                <span className="slide-price">{brl(p.price)}</span>
                <span className="slide-title">{p.title}</span>
                <span className="slide-meta">
                  {TYPE_LABELS[p.type] ?? 'Imóvel'}
                  {p.neighborhood || p.city ? ` em ${[p.neighborhood, p.city].filter(Boolean).join(', ')}` : ''}
                </span>
                <span className="slide-facts">{propertyFacts(p).join('   ')}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
