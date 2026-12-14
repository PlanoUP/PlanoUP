import { useEffect, useState } from 'react'
import { useInView } from '../components/Layout'
import { useProfile } from '../components/ProfileContext'
import { Signature } from '../components/Signature'
import { SITE } from '../config'

/** Número que sobe até o valor quando aparece na tela (direto no valor final com movimento reduzido). */
function Counter({ to, prefix = '', suffix = '' }: { to: number; prefix?: string; suffix?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.6)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(to)
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 1400)
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to])
  return (
    <span ref={ref} aria-label={`${prefix}${to}${suffix}`}>
      <span aria-hidden="true">
        {prefix}
        {n}
        {suffix}
      </span>
    </span>
  )
}

/** Autoridade: retrato amplo do CEO em fundo grafite, dados reais e a assinatura. */
export function Authority() {
  const profile = useProfile()
  const [ref, seen] = useInView<HTMLDivElement>(0.2)
  return (
    <section className="authority" id="sobre" aria-labelledby="sobre-titulo">
      <div ref={ref} className={`wrap authority-grid${seen ? ' is-in' : ''}`}>
        <div className="authority-photo">
          <img src="/ceo-retrato.webp" alt={`${SITE.ceoName}, ${SITE.ceoRole}`} width="960" height="1186" loading="lazy" />
        </div>
        <div className="authority-text">
          <p className="authority-kicker">Quem cuida do seu sonho</p>
          <h2 id="sobre-titulo">Há mais de {SITE.yearsInMarket} anos realizando o sonho da casa própria.</h2>
          <p>
            Na Legalize, cada negociação é acompanhada de perto: da primeira conversa à entrega das chaves, com cuidado com a documentação em
            cada etapa. Foi assim que a Legalize já entregou mais de {SITE.dreamsDelivered} sonhos.
          </p>
          <dl className="figures">
            <div>
              <dt>anos no mercado</dt>
              <dd>
                <Counter to={SITE.yearsInMarket} prefix="+" />
              </dd>
            </div>
            <div>
              <dt>sonhos realizados</dt>
              <dd>
                <Counter to={SITE.dreamsDelivered} suffix="+" />
              </dd>
            </div>
            <div>
              <dt>registro profissional</dt>
              <dd className="figures-small">{profile.creci}</dd>
            </div>
          </dl>
          <Signature />
        </div>
      </div>
    </section>
  )
}
