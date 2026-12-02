import { ArrowRight, Check, ChevronDown, Minus, Sparkles } from 'lucide-react'
import { useLocation } from 'react-router'
import { cn } from '@/utils/cn'
import { COMPARISON, FOUNDERS_OFFER, PLAN_DETAILS, PLANS, SELF_SIGNUP_PLANS, brl, foundersPreviewRequested } from '../offer'
import { Kicker, Reveal, Soon } from '../primitives'
import { track } from '@/lib/analytics'
import { choosePlan } from './actions'
import { CrmPlans } from './CrmPlans'

export function Plans() {
  const { search } = useLocation()
  const showFounders = FOUNDERS_OFFER.enabled || foundersPreviewRequested(search)
  const internalPreview = !FOUNDERS_OFFER.enabled && showFounders

  return (
    <section id="planos" className="scroll-mt-16 bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="planos-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker index="07">Quanto custa</Kicker>
            <h2 id="planos-titulo" className="mt-5 max-w-[18ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
              Planos a partir de {brl(Math.min(...PLANS.map((p) => p.monthly)))}/mês.
            </h2>
          </div>
          <p className="max-w-[26rem] text-[16px] leading-relaxed text-ipg-mute">
            Escolha o plano e crie sua conta. Você paga a implantação uma vez e depois a mensalidade; a Impulsigo confirma o pagamento e ativa o seu site.
          </p>
        </Reveal>

        <div className="mt-10 sm:mt-14 grid gap-5 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.id} delay={i * 90}>
              <article
                className={cn(
                  'flex h-full flex-col rounded-[28px] p-7 sm:p-9',
                  p.featured ? 'bg-ipg-ink text-white shadow-[0_50px_100px_-50px_rgb(37_99_235/0.7)]' : 'bg-ipg-paper text-ipg-navy ring-1 ring-ipg-navy/8',
                )}
              >
                <p className={cn('text-[13px] font-bold tracking-[0.18em] uppercase', p.featured ? 'text-ipg-sky' : 'text-ipg-blue')}>
                  {p.name}
                  {p.badge && (
                    <span className="ml-2 inline-flex rounded-full bg-ipg-sky/15 px-2.5 py-0.5 align-middle text-[10.5px] tracking-[0.08em] text-ipg-sky ring-1 ring-ipg-sky/30">
                      {p.badge}
                    </span>
                  )}
                </p>
                <p className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-[46px] leading-none font-bold tracking-[-0.04em] tabular-nums">{brl(p.monthly)}</span>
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
                {SELF_SIGNUP_PLANS.includes(p.id) ? (
                  <>
                    <a
                      href={`/cadastro?plano=${p.id}`}
                      onClick={() => track('plan_selected', { plan: p.name, via: 'cadastro' })}
                      className={cn(
                        'mt-8 inline-flex h-13 items-center justify-center gap-2 rounded-full px-6 text-[15.5px] font-semibold transition',
                        p.featured ? 'bg-white text-ipg-navy hover:bg-ipg-ice' : 'bg-ipg-navy text-white hover:bg-ipg-blue',
                      )}
                    >
                      Contratar o {p.name}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => choosePlan(p.name)}
                      className={cn(
                        'mt-2 inline-flex min-h-11 items-center justify-center text-[14px] font-medium underline-offset-4 hover:underline',
                        p.featured ? 'text-white/70' : 'text-ipg-mute',
                      )}
                    >
                      Prefiro falar com alguém antes
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => choosePlan(p.name)}
                    className={cn(
                      'mt-8 inline-flex h-13 items-center justify-center rounded-full px-6 text-[15.5px] font-semibold transition',
                      p.featured ? 'bg-white text-ipg-navy hover:bg-ipg-ice' : 'bg-ipg-navy text-white hover:bg-ipg-blue',
                    )}
                  >
                    Falar sobre o {p.name}
                  </button>
                )}
              </article>
            </Reveal>
          ))}
        </div>
        {/* O essencial à vista; a comparação item a item, sob demanda */}
        <dl className="mt-8 grid gap-x-8 gap-y-5 rounded-[24px] bg-ipg-paper p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
          {PLAN_DETAILS.map((d) => (
            <div key={d.title}>
              <dt className="text-[13px] font-bold tracking-[0.08em] text-ipg-navy uppercase">{d.title}</dt>
              <dd className="mt-1.5 text-[14.5px] leading-relaxed text-ipg-mute">{d.text}</dd>
            </div>
          ))}
        </dl>
        <details className="group mt-4 rounded-[24px] ring-1 ring-ipg-navy/10">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 text-[15.5px] font-semibold text-ipg-navy [&::-webkit-details-marker]:hidden">
            Comparar os planos item a item
            <ChevronDown className="size-5 text-ipg-blue transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="overflow-x-auto px-2 pb-4 sm:px-6">
            <table className="w-full min-w-[560px] text-left text-[14.5px]">
              <caption className="sr-only">Comparação entre os planos {PLANS.map((p) => p.name).join(', ')}</caption>
              <thead>
                <tr className="border-b border-ipg-navy/10 text-[13px] text-ipg-mute">
                  <th scope="col" className="py-3 pr-4 font-semibold">Recurso</th>
                  {PLANS.map((p) => (
                    <th key={p.id} scope="col" className="w-28 py-3 text-center font-semibold">
                      {p.name.replace('Impulsigo ', '')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['Imóveis ativos', (p: (typeof PLANS)[number]) => `até ${p.maxProperties}`],
                    ['Fotos por imóvel', (p: (typeof PLANS)[number]) => `até ${p.maxPhotos}`],
                  ] as const
                ).map(([label, value]) => (
                  <tr key={label} className="border-b border-ipg-navy/6">
                    <th scope="row" className="py-3 pr-4 font-medium text-ipg-navy">{label}</th>
                    {PLANS.map((p) => (
                      <td key={p.id} className="py-3 text-center text-[13.5px] font-semibold text-ipg-navy">{value(p)}</td>
                    ))}
                  </tr>
                ))}
                {COMPARISON.map((c) => (
                  <tr key={c.label} className="border-b border-ipg-navy/6 last:border-0">
                    <th scope="row" className="py-3 pr-4 font-medium text-ipg-navy">{c.label}</th>
                    {[c.start, c.pro, c.p360].map((v, i) => (
                      <td key={i} className="py-3 text-center">
                        {v === 'soon' ? (
                          <Soon />
                        ) : v ? (
                          <Check className="mx-auto size-5 text-ipg-blue" aria-label="Incluído" />
                        ) : (
                          <Minus className="mx-auto size-5 text-ipg-navy/30" aria-label="Não incluído" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="py-3 pr-4 font-medium text-ipg-navy">Mensalidade e implantação</th>
                  {PLANS.map((p) => (
                    <td key={p.id} className="py-3 text-center text-[13.5px] font-semibold text-ipg-navy">
                      {brl(p.monthly)}/mês
                      <span className="block font-normal text-ipg-mute">+ {brl(p.setup)} de implantação</span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </details>
        <CrmPlans />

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
