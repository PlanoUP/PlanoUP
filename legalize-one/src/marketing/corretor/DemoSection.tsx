import { ArrowRight, BarChart3, CalendarCheck2, ExternalLink, MousePointerClick, Smartphone, UserPlus } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { useInView } from '../hooks'
import { Kicker, Reveal } from '../primitives'

// Nível 2: o painel interativo é um arquivo à parte, baixado só quando alguém vai usá-lo.
const LivePanel = lazy(() => import('./LivePanel'))

const FLOW = [
  { icon: Smartphone, title: 'O cliente encontra o imóvel', text: 'Pela sua página, pelo link no Instagram ou pelo WhatsApp.' },
  { icon: UserPlus, title: 'O contato cai no seu painel', text: 'Na hora, com nome, imóvel de interesse e de onde veio.' },
  { icon: CalendarCheck2, title: 'Você conduz até a proposta', text: 'Funil, agenda de visitas e retornos, tudo pelo celular.' },
  { icon: BarChart3, title: 'Você vê o que funciona', text: 'Visitantes, imóveis mais vistos e origem dos contatos.' },
]

/**
 * "Como funciona" em três níveis:
 * 1. Explicação imediata (para quem não quer interagir);
 * 2. Painel interativo dentro da página (monta perto da tela no computador; no celular, quando a pessoa pede);
 * 3. Demonstração completa do painel em outra página.
 */
export function DemoSection() {
  const desktop = useIsDesktop()
  const [asked, setAsked] = useState(() => typeof window !== 'undefined' && window.location.hash === '#painel')
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '600px 0px', threshold: 0 })
  const showPanel = asked || (desktop && near)

  return (
    <section id="demonstracao" className="bg-ipg-ink py-16 text-white sm:py-24 lg:py-32" aria-labelledby="demonstracao-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker index="04" dark>
              Como funciona
            </Kicker>
            <h2 id="demonstracao-titulo" className="mt-5 max-w-[17ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
              Como o cliente chega até a proposta.
            </h2>
          </div>
          <p className="max-w-[28rem] text-[16px] leading-relaxed text-white/65">
            Entenda o fluxo em 20 segundos ou teste o painel aqui mesmo. Os dados da demonstração são fictícios e nada é salvo.
          </p>
        </Reveal>

        {/* Nível 1 — explicação imediata */}
        <ol className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {FLOW.map((f, i) => (
            <Reveal as="li" key={f.title} delay={i * 80} className="relative rounded-[22px] bg-white/[0.05] p-5 ring-1 ring-white/10">
              <span className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-ipg-blue/20 text-ipg-sky">
                  <f.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-[13px] text-white/50 tabular-nums">0{i + 1}</span>
              </span>
              <p className="mt-4 font-display text-[18px] font-bold tracking-[-0.01em]">{f.title}</p>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/65">{f.text}</p>
            </Reveal>
          ))}
        </ol>

        {/* Nível 2 — painel interativo */}
        <div ref={ref} className="mt-10 sm:mt-14">
          {showPanel ? (
            <Suspense fallback={<div className="h-[560px] animate-pulse rounded-[24px] bg-white/[0.04]" aria-label="Carregando o painel" />}>
              <LivePanel />
            </Suspense>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-[24px] bg-gradient-to-br from-ipg-blue/25 to-white/[0.03] p-6 ring-1 ring-white/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <p className="flex items-center gap-2 font-display text-[20px] font-bold">
                  <MousePointerClick className="size-5 text-ipg-sky" aria-hidden="true" /> Quer testar?
                </p>
                <p className="mt-1 max-w-md text-[15px] leading-relaxed text-white/70">
                  Simule um contato novo, agende uma visita, registre uma proposta e mova o cliente no funil sem sair da página.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAsked(true)}
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ipg-navy"
              >
                Explorar o painel aqui <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Nível 3 — demonstração completa */}
        <p className="mt-6 text-center">
          <a href="/demonstracao" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ipg-sky hover:text-white">
            Abrir a demonstração completa do painel <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  )
}
