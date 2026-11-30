import { ArrowRight, BadgeCheck, BellRing, CalendarCheck2, Globe } from 'lucide-react'
import type { CSSProperties, MouseEvent } from 'react'
import { DEMO_PERSON } from '../demoData'
import { Kicker } from '../primitives'
import { goToSection } from '../sectionNav'

const d = (ms: number) => ({ '--ipg-delay': `${ms}ms` }) as CSSProperties

const SHORTCUTS = [
  { id: 'solucoes', title: 'Soluções', text: 'o que você recebe' },
  { id: 'demonstracao', title: 'Painel', text: 'veja funcionando' },
  { id: 'duvidas', title: 'Dúvidas', text: 'respostas rápidas' },
]

const jump = (id: string) => (e: MouseEvent) => {
  e.preventDefault()
  goToSection(id)
}

/**
 * Hero do Impulsigo Corretor: o personagem demonstrativo num arco de luz, linhas de arquitetura
 * e cartões flutuantes com o que o produto faz (dados ilustrativos).
 */
export function CorretorHero() {
  return (
    <section id="inicio" className="relative overflow-hidden bg-ipg-ink pt-[84px] text-white sm:pt-[132px]">
      <div aria-hidden="true" className="ipg-grid absolute inset-0" />
      <div aria-hidden="true" className="absolute -top-40 -right-40 size-[640px] rounded-full bg-ipg-blue/25 blur-[120px]" />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-14 sm:gap-12 sm:px-8 sm:pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-28">
        <div className="relative z-10">
          <div className="ipg-rise" style={d(0)}>
            <Kicker dark>Impulsigo Corretor</Kicker>
          </div>
          <h1 className="ipg-lift mt-4 font-display text-[38px] leading-[0.98] font-bold tracking-[-0.045em] min-[380px]:text-[44px] sm:mt-6 sm:text-[72px] lg:text-[80px]" style={d(80)}>
            Você vende imóveis.
            <span className="block text-ipg-sky">Nós elevamos a sua imagem.</span>
          </h1>
          <p className="ipg-lift mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/70 sm:mt-7 sm:text-[19.5px]" style={d(160)}>
            Sua marca, seus imóveis, seus clientes e sua gestão comercial. Tudo em uma única plataforma profissional.
          </p>
          <div className="ipg-rise mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row" style={d(240)}>
            <a href="#criar" onClick={jump('criar')} className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-5 text-[16px] font-semibold whitespace-nowrap text-ipg-navy transition hover:bg-ipg-ice sm:px-7">
              Veja como seria o seu site
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a href="#planos" onClick={jump('planos')} className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/20 px-7 text-[16px] font-semibold text-white transition hover:bg-white/10">
              Ver planos e preços
            </a>
          </div>
          {/* Atalhos para quem quer ir direto ao ponto */}
          <nav aria-label="Atalhos" className="ipg-rise mt-8 grid max-w-[34rem] grid-cols-3 gap-2 border-t border-white/10 pt-5 sm:mt-10 sm:gap-4 sm:pt-6" style={d(320)}>
            {SHORTCUTS.map((s) => (
              <a key={s.id} href={`#${s.id}`} onClick={jump(s.id)} className="group flex min-h-11 flex-col justify-center rounded-xl py-1 text-[13px] text-white/65 sm:text-[13.5px]">
                <span className="flex items-center gap-1 font-display text-[16px] font-bold text-white sm:text-[19px]">
                  {s.title}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
                {s.text}
              </a>
            ))}
          </nav>
        </div>

        {/* Retrato editorial */}
        <div className="relative mx-auto w-full max-w-[400px] sm:max-w-[520px]">
          {/* Linhas de arquitetura */}
          <svg aria-hidden="true" viewBox="0 0 520 620" className="absolute inset-0 size-full text-white/12" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M40 600V250a220 220 0 0 1 440 0v350" />
            <path d="M0 600h520M80 600V270a180 180 0 0 1 360 0v330" strokeDasharray="4 8" />
            <path d="M260 20v40M20 250h40M460 250h40" />
          </svg>
          <div className="ipg-lift relative mx-auto aspect-[4/5] w-[78%]" style={d(200)}>
            <div aria-hidden="true" className="absolute inset-x-[6%] top-[6%] bottom-0 rounded-t-full bg-gradient-to-b from-ipg-sky/45 via-ipg-blue/25 to-transparent blur-2xl" />
            <div className="absolute inset-0 overflow-hidden rounded-t-full bg-gradient-to-b from-[#16305f] to-ipg-night ring-1 ring-white/15">
              <img
                src={DEMO_PERSON.photo}
                srcSet="/demo/corretor-demo-foto-480.webp 480w, /demo/corretor-demo-foto-640.webp 640w, /demo/corretor-demo-foto.webp 860w"
                sizes="(min-width: 1024px) 400px, (min-width: 640px) 405px, 78vw"
                alt="Lucas Andrade, personagem demonstrativo da Impulsigo (foto criada com IA)"
                className="size-full object-cover object-top"
                fetchPriority="high"
                width={860}
                height={953}
              />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ipg-ink/90 to-transparent" />
            </div>
            <p className="absolute inset-x-0 bottom-4 text-center text-[11px] font-medium tracking-[0.06em] text-white/70">
              Personagem demonstrativo · foto criada com IA
            </p>
          </div>

          {/* Cartões flutuantes (ilustrativos) */}
          <div className="ipg-rise absolute top-[12%] -left-[2%] w-[56%] max-w-[250px] sm:-left-[8%]" style={d(700)}>
            <div className="ipg-float rounded-2xl bg-white/95 p-3.5 text-ipg-navy shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] backdrop-blur" style={d(1200)}>
              <p className="flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.12em] text-ipg-blue uppercase">
                <span className="ipg-pulse flex size-5 items-center justify-center rounded-full bg-ipg-sky/20">
                  <BellRing className="size-3" aria-hidden="true" />
                </span>
                Novo contato
              </p>
              <p className="mt-1.5 text-[13.5px] font-bold">Carla quer visitar a casa</p>
              <p className="text-[11.5px] text-ipg-mute">Veio pelo seu site · agora</p>
            </div>
          </div>
          <div className="ipg-rise absolute top-[48%] -right-[1%] w-[50%] max-w-[230px] sm:-right-[6%]" style={d(950)}>
            <div className="ipg-float rounded-2xl bg-ipg-night/90 p-3.5 shadow-[0_30px_60px_-24px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur" style={d(400)}>
              <p className="flex items-center gap-2 text-[12.5px] font-semibold">
                <CalendarCheck2 className="size-4 text-emerald-300" aria-hidden="true" />
                Visita agendada
              </p>
              <p className="mt-1 text-[11.5px] text-white/60">Sábado, 10h · Casa em condomínio</p>
            </div>
          </div>
          <div className="ipg-rise absolute bottom-[9%] -left-[1%] sm:-left-[4%]" style={d(1150)}>
            <div className="ipg-float flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-[12px] font-medium ring-1 ring-white/15 backdrop-blur" style={d(800)}>
              <Globe className="size-3.5 text-ipg-sky" aria-hidden="true" />
              Página no ar com o seu nome
              <BadgeCheck className="size-3.5 text-emerald-300" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </section>
  )
}
