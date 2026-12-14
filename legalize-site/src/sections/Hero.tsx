import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useProfile } from '../components/ProfileContext'
import { photoSrc, useSiteData } from '../components/SiteData'
import { PRICE_RANGES, slugCity, toParams } from '../lib/search'

const SLIDE_MS = 7000

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/**
 * Abertura: fotos reais das cidades atendidas em transição lenta (com leve aproximação), véu escuro,
 * título que entra linha a linha e busca por cidade, bairro e faixa de preço.
 */
export function Hero() {
  const { regionPhotos } = useSiteData()
  const profile = useProfile()
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [ready, setReady] = useState(false)
  const [cidade, setCidade] = useState('')
  const [bairro, setBairro] = useState('')
  const [preco, setPreco] = useState('')

  // Abertura sem fotos ainda: fundo escuro com textura; as fotos entram quando carregam.
  const slides = regionPhotos.filter((p) => p.id !== 'macaiba').slice(0, 4)
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 60)
    return () => window.clearTimeout(id)
  }, [])
  useEffect(() => {
    if (reduced || slides.length < 2) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS)
    return () => window.clearInterval(id)
  }, [reduced, slides.length])

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate(`/imoveis${toParams({ cidade, bairro, preco })}`)
  }

  const current = slides[index]
  return (
    <section className={`hero${ready ? ' is-ready' : ''}`} aria-label="Abertura">
      <div className="hero-media" aria-hidden="true">
        {slides.map((s, i) => (
          <picture key={s.id} className={`hero-slide${i === index ? ' is-active' : ''}`}>
            <source media="(min-width: 900px)" srcSet={photoSrc(s.id, 1920)} />
            <img src={photoSrc(s.id, 960)} alt="" loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} />
          </picture>
        ))}
      </div>
      <div className="hero-veil" aria-hidden="true" />

      <div className="wrap hero-content">
        <p className="hero-kicker">{profile.city} e região</p>
        <h1 className="hero-title">
          <span className="line">
            <span>O próximo capítulo</span>
          </span>{' '}
          <span className="line">
            <span>da sua vida</span>
          </span>{' '}
          <span className="line">
            <span>começa aqui.</span>
          </span>
        </h1>
        <p className="hero-sub">Encontre o imóvel ideal para conquistar seu próximo sonho.</p>

        <form className="search" onSubmit={submit} role="search" aria-label="Buscar imóveis">
          <label className="search-field">
            <span>Cidade</span>
            <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
              <option value="">Todas</option>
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
            Buscar imóveis
          </button>
        </form>
        {current && (
          <p className="hero-credit" key={current.id}>
            {current.place}. Foto: {current.author}, {current.license}
          </p>
        )}
      </div>

      <a className="hero-scroll" href="#regioes" aria-label="Ir para as regiões">
        <span aria-hidden="true" />
      </a>
    </section>
  )
}
