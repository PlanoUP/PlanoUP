import { Link } from 'react-router'
import { brl, propertyFacts, TYPE_LABELS } from '../lib/format'
import type { PublicProperty } from '../lib/publicApi'

export function PropertyCard({ p }: { p: PublicProperty }) {
  const place = [p.neighborhood, p.city].filter(Boolean).join(', ')
  return (
    <Link to={`/imovel/${p.slug}`} className="card">
      <div className="card-photo">
        {p.cover ? <img src={p.cover} alt={p.title} loading="lazy" width="640" height="480" /> : null}
      </div>
      <p className="card-price">{brl(p.price)}</p>
      <h3>{p.title}</h3>
      <p className="card-place">
        {TYPE_LABELS[p.type] ?? 'Imóvel'}
        {place ? ` em ${place}` : ''}
      </p>
      <p className="card-facts">
        {propertyFacts(p).map((f) => (
          <span key={f}>{f}</span>
        ))}
      </p>
    </Link>
  )
}
