import { Check, Sparkles } from 'lucide-react'
import { useLocation } from 'react-router'
import { cn } from '@/utils/cn'
import { FOUNDERS_OFFER, PLANS, brl, foundersPreviewRequested } from '../offer'
import { Kicker, Reveal, Soon } from '../primitives'
import { choosePlan } from './actions'

export function Plans() {
  const { search } = useLocation()
  const showFounders = FOUNDERS_OFFER.enabled || foundersPreviewRequested(search)
  const internalPreview = !FOUNDERS_OFFER.enabled && showFounders

  return (
    <section id="planos" className="scroll-mt-16 bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="planos-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker index="08">Planos</Kicker>
            <h2 id="planos-titulo" className="mt-5 max-w-[18ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
              Uma implantação e uma mensalidade.
            </h2>
          </div>
          <p className="max-w-[26rem] text-[16px] leading-relaxed text-ipg-mute">
            Valores de lançamento. A implantação inclui a configuração da página, o cadastro dos primeiros imóveis e o treinamento.
          </p>
        </Reveal>

        <div className="mt-10 sm:mt-14 grid gap-5 lg:grid-cols-2">
          {PLANS.map((p, i) => (
            <Reveal key={p.id} delay={i * 90}>
              <article
                className={cn(
                  'flex h-full flex-col rounded-[28px] p-7 sm:p-10',
                  p.featured ? 'bg-ipg-ink text-white shadow-[0_50px_100px_-50px_rgb(37_99_235/0.7)]' : 'bg-ipg-paper text-ipg-navy ring-1 ring-ipg-navy/8',
                )}
              >
                <p className={cn('text-[13px] font-bold tracking-[0.18em] uppercase', p.featured ? 'text-ipg-sky' : 'text-ipg-blue')}>{p.name}</p>
                <p className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-[52px] leading-none font-bold tracking-[-0.04em] tabular-nums">{brl(p.monthly)}</span>
                  <span className={p.featured ? 'text-white/60' : 'text-ipg-mute'}>/mês</span>
                </p>
                <p className={cn('mt-2 text-[14.5px]', p.featured ? 'text-white/60' : 'text-ipg-mute')}>+ {brl(p.setup)} de implantação</p>
                <p className={cn('mt-5 text-[15.5px] leading-relaxed', p.featured ? 'text-white/80' : 'text-ipg-navy/80')}>{p.pitch}</p>
                <ul className="mt-6 flex-1 space-y-3">
                  {p.items.map((it) => (
                    <li key={it.text} className="flex items-start gap-3 text-[15px]">
                      <Check className={cn('mt-0.5 size-4 shrink-0', p.featured ? 'text-ipg-sky' : 'text-ipg-blue')} aria-hidden="true" />
                      <span>
                        {it.text} {it.soon && <Soon className={p.featured ? 'text-amber-300' : undefined} />}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => choosePlan(p.name)}
                  className={cn(
                    'mt-8 inline-flex h-13 items-center justify-center rounded-full px-6 text-[15.5px] font-semibold transition',
                    p.featured ? 'bg-white text-ipg-navy hover:bg-ipg-ice' : 'bg-ipg-navy text-white hover:bg-ipg-blue',
                  )}
                >
                  Quero o {p.name}
                </button>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-[13px] text-ipg-mute">Sem cobrança automática: a contratação é feita com proposta e contrato. Tour 3D profissional de um imóvel específico é orçado à parte.</p>

        {showFounders && (
          <Reveal className="mt-12">
            <div className="relative rounded-[28px] border-2 border-dashed border-amber-400/60 bg-amber-50/60 p-7 sm:p-10">
              {internalPreview && (
                <span className="absolute -top-3 left-6 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
                  Prévia interna · não publicada
                </span>
              )}
              <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="flex items-center gap-2 text-[13px] font-bold tracking-[0.16em] text-amber-700 uppercase">
                    <Sparkles className="size-4" aria-hidden="true" /> {FOUNDERS_OFFER.name}
                  </p>
                  <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.03em] text-ipg-navy">
                    {brl(FOUNDERS_OFFER.setup)} de implantação + {brl(FOUNDERS_OFFER.monthly)}/mês
                  </p>
                  <ul className="mt-4 space-y-2 text-[14.5px] text-ipg-navy/80">
                    {FOUNDERS_OFFER.terms.map((t) => (
                      <li key={t} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" /> {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => choosePlan(FOUNDERS_OFFER.name)}
                  className="inline-flex h-13 items-center justify-center rounded-full bg-ipg-navy px-6 text-[15px] font-semibold text-white"
                >
                  Quero ser fundador
                </button>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  )
}
