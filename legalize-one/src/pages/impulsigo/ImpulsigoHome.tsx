import { ArrowRight, ArrowUpRight, BarChart3, Compass, Fingerprint, Workflow } from 'lucide-react'
import { Suspense, lazy, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ImpulsigoLayout } from '@/marketing/ImpulsigoLayout'
import { imobiliariasHref } from '@/marketing/links'
import { useHashScroll } from '@/marketing/useHashScroll'
import { useDeferredRest } from '@/marketing/useDeferred'
import { useImpulsigoMeta } from '@/marketing/useImpulsigoMeta'
import { Kicker, Reveal, Soon } from '@/marketing/primitives'
import { HeroStage } from '@/marketing/sections/HeroStage'
import type { PageSection } from '@/marketing/sectionNav'

const StoryScroll = lazy(() => import('@/marketing/sections/StoryScroll').then((m) => ({ default: m.StoryScroll })))

const SECTIONS: PageSection[] = [
  { id: 'inicio', label: 'Início', group: 'Conhecer', menuOnly: true },
  { id: 'solucoes', label: 'Soluções', group: 'Conhecer' },
  { id: 'plataforma', label: 'Como funciona', group: 'Experimentar' },
  { id: 'diferenciais', label: 'Diferenciais', group: 'Conhecer' },
  { id: 'comecar', label: 'Começar', group: 'Decidir', menuOnly: true },
]
const LINKS = [
  { label: 'Corretores', to: '/corretores' },
  { label: 'Demonstração', to: '/demonstracao', external: true },
]

const d = (ms: number) => ({ '--ipg-delay': `${ms}ms` }) as CSSProperties

const PILLARS = [
  { icon: Fingerprint, title: 'Presença', text: 'Página própria, com a sua marca, que transmite confiança antes do primeiro contato.' },
  { icon: Compass, title: 'Posicionamento', text: 'Você aparece como especialista, com região, nicho e diferenciais bem definidos.' },
  { icon: Workflow, title: 'Gestão comercial', text: 'Contatos, visitas e propostas organizados num funil simples de usar.' },
  { icon: BarChart3, title: 'Inteligência', text: 'Indicadores que mostram de onde vêm os clientes e o que funciona.' },
]

/** Página da empresa (impulsigo.vercel.app → /inicio). */
export default function ImpulsigoHome() {
  useImpulsigoMeta({
    title: 'Impulsigo · Seu talento merece uma presença à altura',
    description: 'Presença digital, gestão comercial e inteligência de negócio para profissionais. Página profissional, funil de clientes e indicadores em uma única estrutura.',
    path: '/inicio',
  })
  useHashScroll()
  const rest = useDeferredRest()
  return (
    <ImpulsigoLayout tone="dark" sections={SECTIONS} links={LINKS} cta={{ label: 'Experimente na prática', to: '/corretores#criar' }}>
      {/* HERO */}
      <section id="inicio" className="relative overflow-hidden bg-ipg-ink pt-[92px] text-white sm:pt-[140px]">
        <div aria-hidden="true" className="ipg-grid absolute inset-0" />
        <div aria-hidden="true" className="ipg-beam absolute -top-24 left-1/2 h-[1000px] w-[70%] -translate-x-1/2" />
        <div className="relative mx-auto max-w-[1240px] px-5 text-center sm:px-8">
          <p className="ipg-rise hidden items-center gap-2 rounded-full sm:inline-flex border border-white/12 bg-white/5 px-4 py-1.5 text-[12.5px] font-medium text-white/75 backdrop-blur" style={d(0)}>
            <span className="size-1.5 rounded-full bg-ipg-sky" />
            Presença digital, gestão comercial e inteligência de negócio
          </p>
          <h1 className="ipg-lift mx-auto max-w-[15ch] font-display text-[38px] leading-[0.98] font-bold tracking-[-0.045em] min-[380px]:text-[44px] sm:mt-7 sm:text-[68px] lg:text-[84px]" style={d(80)}>
            Seu talento merece uma presença <span className="text-ipg-sky">à altura.</span>
          </h1>
          <p className="ipg-lift mx-auto mt-5 max-w-[38rem] text-[17px] leading-relaxed text-white/70 sm:mt-6 sm:text-[19px]" style={d(160)}>
            Sua presença digital trabalhando para gerar confiança, contatos e negócios.
            <span className="hidden sm:inline"> A Impulsigo entrega a estrutura completa: página profissional, gestão de clientes e indicadores.</span>
          </p>
          <div className="ipg-rise mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:items-center" style={d(240)}>
            <a href="#solucoes" className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 text-[15.5px] font-semibold text-ipg-navy transition hover:bg-ipg-ice">
              Conheça nossas soluções
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <Link
              to="/corretores#criar"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/20 px-7 text-[15.5px] font-semibold text-white transition hover:bg-white/10"
            >
              Experimente na prática
            </Link>
          </div>
        </div>
        <HeroStage className="mt-10 px-3 pb-14 sm:mt-20 sm:pb-28" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-white" />
      </section>

      {/* Espaço reservado enquanto o resto monta (o rodapé não sobe para a tela e depois desce). */}
      {!rest && <div aria-hidden="true" className="h-[150vh]" />}
      {rest && (
        <>
          {/* SOLUÇÕES: lista editorial, não cartões */}
          <section id="solucoes" className="bg-white py-16 sm:py-24 lg:py-32">
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
              <Reveal>
                <Kicker index="01">Soluções</Kicker>
                <h2 className="mt-5 max-w-[18ch] font-display text-[38px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[56px]">
                  Montamos a sua estrutura digital, não apenas um site.
                </h2>
              </Reveal>
              <div className="mt-10 sm:mt-14 border-t border-ipg-navy/10">
                {[
                  {
                    name: 'Impulsigo Corretor',
                    who: 'Para corretores autônomos e em início de carreira',
                    text: 'Página profissional, vitrine de imóveis, funil de clientes e indicadores. A partir de R$ 69,90/mês, com implantação gratuita.',
                    to: '/corretores',
                    tag: 'Novo',
                  },
                  {
                    name: 'Impulsigo Imobiliária',
                    who: 'Para imobiliárias com equipe',
                    text: 'Site com a marca da imobiliária, tour 3D, painel para gerentes e corretores e resultados por imóvel.',
                    href: imobiliariasHref(),
                    tag: 'Disponível',
                  },
                ].map((p, i) => {
                  const inner = (
                    <>
                      <span className="font-display text-[14px] text-ipg-navy/70 tabular-nums">0{i + 1}</span>
                      <span>
                        <span className="flex flex-wrap items-center gap-3">
                          <span className="font-display text-[30px] font-bold tracking-[-0.035em] transition-colors group-hover:text-ipg-blue sm:text-[44px]">{p.name}</span>
                          <span className="rounded-full bg-ipg-ice px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-ipg-blue uppercase">{p.tag}</span>
                        </span>
                        <span className="mt-1 block text-[15px] font-medium text-ipg-navy/70">{p.who}</span>
                      </span>
                      <span className="text-[15.5px] leading-relaxed text-ipg-mute">{p.text}</span>
                      <span className="flex size-12 items-center justify-center justify-self-end rounded-full border border-ipg-navy/12 transition group-hover:-rotate-45 group-hover:border-ipg-blue group-hover:bg-ipg-blue group-hover:text-white">
                        <ArrowRight className="size-5" aria-hidden="true" />
                      </span>
                    </>
                  )
                  const cls = 'group grid items-center gap-4 border-b border-ipg-navy/10 py-9 md:grid-cols-[40px_1.1fr_1fr_48px] md:gap-8'
                  return (
                    <Reveal key={p.name} delay={i * 90}>
                      {'to' in p && p.to ? (
                        <Link to={p.to} className={cls}>
                          {inner}
                        </Link>
                      ) : (
                        <a href={p.href} className={cls}>
                          {inner}
                        </a>
                      )}
                    </Reveal>
                  )
                })}
                <Reveal delay={180}>
                  <div className="grid items-center gap-4 border-b border-ipg-navy/10 py-9 opacity-75 md:grid-cols-[40px_1.1fr_1fr_48px] md:gap-8">
                    <span className="font-display text-[14px] text-ipg-navy/70">03</span>
                    <span className="flex flex-wrap items-center gap-3">
                      <span className="font-display text-[30px] font-bold tracking-[-0.035em] sm:text-[44px]">Outros profissionais</span>
                      <Soon />
                    </span>
                    <span className="text-[15.5px] leading-relaxed text-ipg-mute">
                      A mesma estrutura para profissões que vivem de confiança e indicação. Outros segmentos virão depois da validação no mercado imobiliário.
                    </span>
                    <span />
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* NARRATIVA POR ROLAGEM */}
          <Suspense fallback={<div aria-hidden="true" className="min-h-[1200px] bg-ipg-paper" />}>
          <StoryScroll
            id="plataforma"
            heading={
              <Reveal>
                <Kicker index="02">A plataforma em cinco momentos</Kicker>
                <h2 className="mt-5 max-w-[20ch] font-display text-[38px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[56px]">
                  Role e veja a estrutura que um corretor recebe.
                </h2>
              </Reveal>
            }
          />
          </Suspense>

          {/* PILARES */}
          <section id="diferenciais" className="bg-white py-16 sm:py-24 lg:py-32">
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
              <Reveal>
                <Kicker index="03">O que entregamos</Kicker>
                <h2 className="mt-5 max-w-[22ch] font-display text-[38px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[56px]">
                  Quatro camadas que um site comum não tem.
                </h2>
              </Reveal>
              <div className="mt-10 sm:mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
                {PILLARS.map((p, i) => (
                  <Reveal key={p.title} delay={i * 80}>
                    <div className="border-t-2 border-ipg-navy pt-6">
                      <p.icon className="size-6 text-ipg-blue" aria-hidden="true" />
                      <h3 className="mt-5 font-display text-[22px] font-bold tracking-[-0.02em]">{p.title}</h3>
                      <p className="mt-2 text-[15.5px] leading-relaxed text-ipg-mute">{p.text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* CTA FINAL */}
          <section id="comecar" className="relative overflow-hidden bg-ipg-ink py-16 text-white sm:py-24 lg:py-32">
            <div aria-hidden="true" className="ipg-grid absolute inset-0" />
            <div aria-hidden="true" className="absolute top-1/2 left-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ipg-blue/30 blur-[100px]" />
            <div className="relative mx-auto max-w-[900px] px-5 text-center sm:px-8">
              <Reveal>
                <h2 className="font-display text-[38px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[60px]">Veja como ficaria o seu site em menos de um minuto.</h2>
                <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/65">
                  Escolha um estilo, coloque seu nome e sua foto. A prévia muda na hora, sem cadastro.
                </p>
                <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link to="/corretores#criar" className="inline-flex h-13 items-center gap-2 rounded-full bg-ipg-sky px-7 text-[15.5px] font-semibold text-ipg-ink transition hover:bg-white">
                    Criar minha prévia
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <a href="/demonstracao" className="inline-flex h-13 items-center gap-2 rounded-full border border-white/20 px-7 text-[15.5px] font-semibold transition hover:bg-white/10">
                    Abrir demonstração completa
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </Reveal>
            </div>
          </section>
        </>
      )}
    </ImpulsigoLayout>
  )
}
