import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useProfile } from '../components/ProfileContext'
import { PRICE_RANGES, slugCity, toParams } from '../lib/search'

/** Vídeo real da Legalize (casa entregue), tratado: sem a interface do Instagram, sem som, com fade no laço. */
const VIDEO = {
  wide: { src: '/video/capa-1280.mp4', poster: '/video/capa-1280.jpg' },
  tall: { src: '/video/capa-720.mp4', poster: '/video/capa-720.jpg' },
}

/** Sem vídeo para quem pediu menos movimento ou está com conexão lenta/economia de dados: fica a imagem parada. */
function canPlayVideo(): boolean {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '')) return false
  return true
}

/** Abertura: vídeo da Legalize em tela cheia, véu escuro, título linha a linha e busca por cidade, bairro e preço. */
export function Hero() {
  const profile = useProfile()
  const navigate = useNavigate()
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 760px)').matches)
  const [playVideo] = useState(canPlayVideo)
  const [cidade, setCidade] = useState('')
  const [bairro, setBairro] = useState('')
  const [preco, setPreco] = useState('')

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 60)
    const mq = window.matchMedia('(min-width: 760px)')
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => {
      window.clearTimeout(id)
      mq.removeEventListener('change', on)
    }
  }, [])

  // Troca de versão (celular/computador) recarrega o vídeo e continua tocando.
  useEffect(() => {
    const v = video.current
    if (!v) return
    v.load()
    void v.play().catch(() => undefined)
  }, [wide])

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate(`/imoveis${toParams({ cidade, bairro, preco })}`)
  }

  const media = wide ? VIDEO.wide : VIDEO.tall
  return (
    <section className={`hero${ready ? ' is-ready' : ''}`} aria-label="Abertura">
      <div className="hero-media" aria-hidden="true">
        {playVideo ? (
          <video ref={video} className="hero-video" poster={media.poster} autoPlay muted loop playsInline preload="auto" disablePictureInPicture>
            <source src={media.src} type="video/mp4" />
          </video>
        ) : (
          <img className="hero-video" src={media.poster} alt="" fetchPriority="high" />
        )}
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
      </div>

      <a className="hero-scroll" href="#regioes" aria-label="Ir para as regiões">
        <span aria-hidden="true" />
      </a>
    </section>
  )
}
