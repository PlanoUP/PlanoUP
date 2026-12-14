import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { FloatingWhatsApp, Footer, Header, WhatsAppLink } from '../components/Layout'
import { LeadForm } from '../components/LeadForm'
import { useProfile } from '../components/ProfileContext'
import { PropertyCard } from '../components/PropertyCard'
import { brl, PURPOSE_LABELS, TYPE_LABELS } from '../lib/format'
import { loadProperties, track, type PublicPhoto, type PublicProperty } from '../lib/publicApi'

function Gallery({ photos, title, onOpen }: { photos: PublicPhoto[]; title: string; onOpen: (i: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  if (!photos.length) return <div className="gallery-empty">Fotos em breve</div>
  return (
    <div className="gallery">
      <div
        className="gallery-track"
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget
          const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth
          setIndex(Math.min(photos.length - 1, Math.round(el.scrollLeft / (w + 8))))
        }}
      >
        {photos.map((ph, i) => (
          <button key={ph.id} type="button" onClick={() => onOpen(i)} aria-label={`Ver foto ${i + 1} de ${photos.length} em tela cheia`}>
            <img src={i < 2 ? ph.url : ph.thumb ?? ph.url} alt={ph.alt || `${title}, foto ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <span className="gallery-count" aria-live="polite">
          {index + 1} de {photos.length}
        </span>
      )}
    </div>
  )
}

function Viewer({ photos, start, onClose }: { photos: PublicPhoto[]; start: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(start)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const go = (d: number) => setI((v) => (v + d + photos.length) % photos.length)
  return (
    <dialog
      ref={ref}
      className="viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
      aria-label="Fotos em tela cheia"
    >
      <div className="viewer-inner">
        <img src={photos[i].url} alt={photos[i].alt || `Foto ${i + 1}`} />
        <button className="viewer-btn viewer-close" type="button" onClick={() => ref.current?.close()} aria-label="Fechar">
          ✕
        </button>
        {photos.length > 1 && (
          <>
            <button className="viewer-btn viewer-prev" type="button" onClick={() => go(-1)} aria-label="Foto anterior">
              ‹
            </button>
            <button className="viewer-btn viewer-next" type="button" onClick={() => go(1)} aria-label="Próxima foto">
              ›
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}

export default function PropertyPage() {
  const { slug } = useParams()
  const profile = useProfile()
  const [data, setData] = useState<{ p: PublicProperty | null; photos: PublicPhoto[]; others: PublicProperty[] } | null>(null)
  const [viewer, setViewer] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setData(null)
    loadProperties()
      .then(({ properties, photos }) => {
        const p = properties.find((x) => x.slug === slug) ?? null
        setData({ p, photos: p ? photos.get(p.id) ?? [] : [], others: properties.filter((x) => x.slug !== slug).slice(0, 3) })
        if (p) document.title = `${p.title} · Legalize Soluções Imobiliárias`
      })
      .catch(() => setData({ p: null, photos: [], others: [] }))
  }, [slug])

  useEffect(() => {
    if (data?.p) track(profile.tenantId, 'property_view', data.p.id)
  }, [data?.p, profile.tenantId])

  if (!data) {
    return (
      <>
        <Header />
        <p className="wrap mgr muted">Carregando imóvel…</p>
      </>
    )
  }

  const p = data.p
  if (!p) {
    return (
      <>
        <Header />
        <main className="wrap mgr">
          <h1 className="h2">Este imóvel não está mais disponível.</h1>
          <p style={{ marginTop: 12 }}>Ele pode ter sido vendido ou retirado do site. Veja os outros imóveis ou fale com a Legalize.</p>
          <p style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link className="btn" to="/#imoveis">
              Ver imóveis
            </Link>
            <WhatsAppLink text="Olá! Vim pelo site da Legalize.">Falar no WhatsApp</WhatsAppLink>
          </p>
        </main>
        <Footer />
      </>
    )
  }

  const place = [p.neighborhood, p.city, p.state].filter(Boolean).join(', ')
  const facts: [number | null, string, string][] = [
    [p.bedrooms, 'quarto', 'quartos'],
    [p.suites, 'suíte', 'suítes'],
    [p.bathrooms, 'banheiro', 'banheiros'],
    [p.parking, 'vaga', 'vagas'],
  ]
  const shown = facts.filter(([n]) => n && n > 0)
  const message = `Olá! Vi o imóvel "${p.title}" no site da Legalize e quero mais informações.`

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: p!.title, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      /* a pessoa cancelou o compartilhamento */
    }
  }

  return (
    <>
      <Header />
      <main className="wrap" style={{ paddingBottom: 64 }}>
        <Link className="back" to="/#imoveis">
          ‹ Todos os imóveis
        </Link>
        <Gallery photos={data.photos} title={p.title} onOpen={(i) => {
          setViewer(i)
          track(profile.tenantId, 'gallery_interaction', p.id)
        }} />
        <div className="prop">
          <div>
            <p className="muted">
              {TYPE_LABELS[p.type] ?? 'Imóvel'}
              {p.purpose ? ` para ${PURPOSE_LABELS[p.purpose]?.toLowerCase() ?? p.purpose}` : ''}
            </p>
            <h1 style={{ marginTop: 6 }}>{p.title}</h1>
            <p className="prop-price">{brl(p.price)}</p>
            {place && <p className="prop-place">{place}</p>}
            {(shown.length > 0 || p.built_area) && (
              <ul className="facts">
                {shown.map(([n, one, many]) => (
                  <li key={one}>
                    <b>{n}</b>
                    <span>{n === 1 ? one : many}</span>
                  </li>
                ))}
                {p.built_area ? (
                  <li>
                    <b>{Number(p.built_area).toLocaleString('pt-BR')} m²</b>
                    <span>área construída</span>
                  </li>
                ) : null}
              </ul>
            )}
            {p.description && <p className="prop-desc">{p.description}</p>}
            {p.amenities && p.amenities.length > 0 && (
              <ul className="amenities" aria-label="Diferenciais">
                {p.amenities.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>
          <aside className="aside" aria-label="Contato sobre este imóvel">
            <WhatsAppLink text={message} propertyId={p.id}>
              Perguntar no WhatsApp
            </WhatsAppLink>
            <LeadForm title="Agendar uma visita" submitLabel="Pedir visita" property={{ id: p.id, title: p.title }} />
            <button type="button" className="link" onClick={() => void share()}>
              {copied ? 'Link copiado' : 'Compartilhar este imóvel'}
            </button>
          </aside>
        </div>
        {data.others.length > 0 && (
          <section style={{ marginTop: 72 }} aria-labelledby="outros">
            <h2 id="outros" className="h2" style={{ marginBottom: 24, fontSize: 32 }}>
              Outros imóveis
            </h2>
            <div className="grid">
              {data.others.map((o) => (
                <PropertyCard key={o.id} p={o} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
      <FloatingWhatsApp text={message} propertyId={p.id} />
      {viewer !== null && <Viewer photos={data.photos} start={viewer} onClose={() => setViewer(null)} />}
    </>
  )
}
