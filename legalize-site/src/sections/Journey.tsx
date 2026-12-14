import { useEffect, useRef, useState } from 'react'
import { photoSrc, useSiteData } from '../components/SiteData'

const STEPS = [
  { title: 'Encontramos o imóvel ideal', text: 'A partir do que cabe na sua vida e no seu bolso, buscamos as opções certas nas cidades da região.' },
  { title: 'Orientamos o financiamento', text: 'Você entende as possibilidades de crédito e o caminho mais simples para a sua situação.' },
  { title: 'Acompanhamos a documentação', text: 'Cada papel conferido e no lugar, para a compra seguir com segurança.' },
  { title: 'Até a entrega das chaves', text: 'Seguimos juntos até o dia de abrir a porta da casa nova.' },
]

/** Jornada da compra: a linha de progresso acompanha a rolagem e cada etapa acende ao chegar. */
export function Journey() {
  const { regionPhotos } = useSiteData()
  const list = useRef<HTMLOListElement>(null)
  const [progress, setProgress] = useState(0)
  const [active, setActive] = useState(-1)
  const bg = regionPhotos.find((p) => p.id === 'extremoz-praia') ?? regionPhotos[0]

  useEffect(() => {
    const el = list.current
    if (!el) return
    let frame = 0
    const update = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const mid = window.innerHeight * 0.6
      const p = Math.max(0, Math.min(1, (mid - r.top) / r.height))
      setProgress(p)
      const items = Array.from(el.children) as HTMLElement[]
      setActive(items.reduce((acc, item, i) => (item.getBoundingClientRect().top < mid ? i : acc), -1))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section className="journey" id="como-funciona" aria-labelledby="jornada-titulo">
      {bg && (
        <div className="journey-bg" aria-hidden="true" style={{ backgroundImage: `url(${photoSrc(bg.id, 1920)})` }} />
      )}
      <div className="wrap journey-grid">
        <div className="journey-intro">
          <h2 id="jornada-titulo">A conquista do primeiro imóvel</h2>
          <p>A casa própria pode estar mais perto do que parece. Veja como a Legalize caminha com você.</p>
        </div>
        <ol className="steps" ref={list} style={{ ['--progress' as string]: progress }}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={i <= active ? 'is-on' : ''}>
              <span className="step-n" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
