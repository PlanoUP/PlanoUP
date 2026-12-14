import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { FloatingWhatsApp, Footer, Header } from '../components/Layout'
import { useProfile } from '../components/ProfileContext'
import { PropertyCard } from '../components/PropertyCard'
import { useSiteData } from '../components/SiteData'
import { WishForm } from '../components/WishForm'
import { track } from '../lib/publicApi'
import { describeQuery, matches, PRICE_RANGES, readQuery, slugCity, toParams } from '../lib/search'

/** Resultados da busca da abertura (e das regiões). Sem resultado: pedido de busca personalizada. */
export default function SearchPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const profile = useProfile()
  const { properties, loadError } = useSiteData()
  const query = readQuery(params)
  const [cidade, setCidade] = useState(query.cidade)
  const [bairro, setBairro] = useState(query.bairro)
  const [preco, setPreco] = useState(query.preco)

  useEffect(() => {
    setCidade(query.cidade)
    setBairro(query.bairro)
    setPreco(query.preco)
  }, [query.cidade, query.bairro, query.preco])

  const cityLabel = profile.regions.find((r) => slugCity(r) === query.cidade)
  useEffect(() => {
    document.title = `${cityLabel ? `Imóveis em ${cityLabel}` : 'Imóveis'} · Legalize Soluções Imobiliárias`
    if (query.cidade || query.bairro || query.preco) track(profile.tenantId, 'search')
  }, [cityLabel, query.cidade, query.bairro, query.preco, profile.tenantId])

  const results = useMemo(() => (properties ?? []).filter((p) => matches(p, query)), [properties, query])

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate(`/imoveis${toParams({ cidade, bairro, preco })}`)
  }

  return (
    <>
      <Header />
      <main className="results">
        <div className="wrap">
          <h1>{cityLabel ? `Imóveis em ${cityLabel}` : 'Imóveis'}</h1>
          <form className="search search-inline" onSubmit={submit} role="search" aria-label="Refinar busca">
            <label className="search-field">
              <span>Cidade</span>
              <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
                <option value="">Todas as cidades</option>
                {profile.regions.map((r) => (
                  <option key={r} value={slugCity(r)}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="search-field search-bairro">
              <span>Bairro</span>
              <input value={bairro} onChange={(e) => setBairro(e.target.value)} placeholder="Qualquer bairro" maxLength={60} />
            </label>
            <label className="search-field">
              <span>Faixa de preço</span>
              <select value={preco} onChange={(e) => setPreco(e.target.value)}>
                {PRICE_RANGES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn search-btn">
              Buscar
            </button>
          </form>

          {properties === null ? (
            <p className="muted">Carregando imóveis…</p>
          ) : results.length > 0 ? (
            <>
              <p className="muted results-count">
                {results.length} {results.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
              </p>
              <div className="grid">
                {results.map((p) => (
                  <PropertyCard key={p.id} p={p} />
                ))}
              </div>
            </>
          ) : (
            <div className="results-empty">
              <div>
                <h2>{loadError ? 'A vitrine não carregou agora.' : 'Ainda não há imóvel publicado com essa busca.'}</h2>
                <p>
                  A Legalize faz a busca por você. {describeQuery(query, cityLabel)} Confirme os detalhes abaixo e receba as opções pelo
                  WhatsApp.
                </p>
              </div>
              <WishForm key={toParams(query)} initial={query} />
            </div>
          )}
        </div>
      </main>
      <Footer />
      <FloatingWhatsApp text={`Olá! Vim pelo site da Legalize. ${describeQuery(query, cityLabel)}`} />
    </>
  )
}
