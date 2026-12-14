import { Link } from 'react-router'
import { useInView } from '../components/Layout'
import { useProfile } from '../components/ProfileContext'
import { photoSrc, useSiteData } from '../components/SiteData'
import { slugCity } from '../lib/search'

const CITY_COUNT: Record<number, string> = { 2: 'Duas', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis' }

/** Regiões: painéis com a foto real de cada cidade. Desktop: o painel abre ao passar o mouse. Celular: desliza. */
export function Regions() {
  const profile = useProfile()
  const { properties, regionPhotos } = useSiteData()
  const [ref, seen] = useInView<HTMLDivElement>(0.2)

  return (
    <section className="regions" id="regioes" aria-labelledby="regioes-titulo">
      <div className="wrap regions-head">
        <h2 id="regioes-titulo">Explore nossas regiões</h2>
        <p>
          {CITY_COUNT[profile.regions.length] ?? profile.regions.length} cidades da Grande Natal, o mesmo cuidado do primeiro contato à chave na mão.
        </p>
      </div>
      <div ref={ref} className={`regions-track${seen ? ' is-in' : ''}`}>
        {profile.regions.map((city, i) => {
          const photo = regionPhotos.find((p) => slugCity(p.city) === slugCity(city) && p.id !== 'extremoz-praia')
          const count = (properties ?? []).filter((p) => slugCity(p.city ?? '') === slugCity(city)).length
          return (
            <Link key={city} to={`/imoveis?cidade=${slugCity(city)}`} className="region" style={{ transitionDelay: `${i * 90}ms` }}>
              {photo ? (
                <picture>
                  <source media="(min-width: 900px)" srcSet={photoSrc(photo.id, 1920)} />
                  <img src={photoSrc(photo.id, 960)} alt={photo.place} loading="lazy" />
                </picture>
              ) : (
                <span className="region-blank" aria-hidden="true" />
              )}
              <span className="region-text">
                <span className="region-city">{city}</span>
                <span className="region-meta">
                  {count > 0 ? `${count} ${count === 1 ? 'imóvel disponível' : 'imóveis disponíveis'}` : 'Consulta personalizada'}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
