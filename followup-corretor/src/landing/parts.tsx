import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { checkoutHref, PRODUCT, type PlanId } from '../config.ts'

/** Botão de compra do plano (link da Cakto com as UTMs da visita; sem link, WhatsApp de vendas). */
export function Buy({ plan = 'essencial', label, className = '' }: { plan?: PlanId; label?: string; className?: string }) {
  const { href, external } = useMemo(() => checkoutHref(plan, window.location.search), [plan])
  const text = label ?? (plan === 'pro' ? `Quero o Pro por R$ ${PRODUCT.pricePro}` : `Quero o Essencial por R$ ${PRODUCT.price}`)
  return (
    <a className={`lp-buy ${className}`} href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {text}
    </a>
  )
}

/** Pixel e UTMs da Utmify, só com o ID configurado. */
export function useUtmify() {
  useEffect(() => {
    if (!PRODUCT.utmifyPixelId || document.getElementById('utmify-pixel')) return
    ;(window as unknown as { pixelId: string }).pixelId = PRODUCT.utmifyPixelId
    const pixel = document.createElement('script')
    pixel.id = 'utmify-pixel'
    pixel.async = true
    pixel.defer = true
    pixel.src = 'https://cdn.utmify.com.br/scripts/pixel/pixel.js'
    document.head.appendChild(pixel)
    const utms = document.createElement('script')
    utms.src = 'https://cdn.utmify.com.br/scripts/utms/latest.js'
    utms.async = true
    utms.defer = true
    utms.setAttribute('data-utmify-prevent-xcod-sck', '')
    utms.setAttribute('data-utmify-prevent-subids', '')
    document.head.appendChild(utms)
  }, [])
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Elementos com data-reveal entram suavemente quando aparecem na tela (uma vez). */
export function useReveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    if (reduced() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

/** Visível na tela? (para pausar animações e contar números) */
export function useInView<T extends HTMLElement>(margin = '0px'): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return setInView(true)
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, inView]
}

/** Número que conta até o valor quando aparece (uma vez; termina mesmo se a pessoa rolar adiante). */
export function Count({ to, prefix = '', suffix = '' }: { to: number; prefix?: string; suffix?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>()
  const [n, setN] = useState(() => (reduced() ? to : 0))
  const started = useRef(false)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  useEffect(() => {
    if (!inView || started.current) return
    started.current = true
    if (reduced()) return setN(to)
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [inView, to])
  return (
    <span ref={ref} className="lp-count">
      {prefix}
      {n}
      {suffix}
    </span>
  )
}

export interface Screen {
  src: string
  alt: string
  label: string
}

/** Celular com telas reais alternando sozinhas (pausa fora da tela, ao passar o mouse ou com menos movimento). */
export function PhoneShow({ screens, interval = 3400, eager }: { screens: Screen[]; interval?: number; eager?: boolean }) {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const [ref, inView] = useInView<HTMLDivElement>()
  useEffect(() => {
    if (hold || !inView || reduced() || screens.length < 2) return
    const id = window.setTimeout(() => setI((x) => (x + 1) % screens.length), interval)
    return () => window.clearTimeout(id)
  }, [i, hold, inView, interval, screens.length])
  return (
    <div ref={ref} className="lp-show" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <figure className="lp-phone">
        <div className="lp-screen">
          {screens.map((s, k) => (
            <img
              key={s.src}
              src={s.src}
              alt={k === i ? s.alt : ''}
              aria-hidden={k !== i}
              width={390}
              height={844}
              loading={eager && k === 0 ? 'eager' : 'lazy'}
              fetchPriority={eager && k === 0 ? 'high' : 'auto'}
              className={k === i ? 'is-on' : ''}
            />
          ))}
        </div>
      </figure>
      {screens.length > 1 && (
        <div className="lp-show-tabs" role="tablist" aria-label="Telas do app">
          {screens.map((s, k) => (
            <button key={s.src} type="button" role="tab" aria-selected={k === i} className={k === i ? 'is-on' : ''} onClick={() => setI(k)}>
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Phone({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  return (
    <figure className="lp-phone">
      <div className="lp-screen">
        <img src={src} alt={alt} width={390} height={844} loading={eager ? 'eager' : 'lazy'} className="is-on" />
      </div>
    </figure>
  )
}

export function Section({ id, className = '', children, label }: { id?: string; className?: string; children: ReactNode; label?: string }) {
  return (
    <section id={id} className={`lp-sec ${className}`} aria-labelledby={label}>
      <div className="lp-wrap">{children}</div>
    </section>
  )
}
