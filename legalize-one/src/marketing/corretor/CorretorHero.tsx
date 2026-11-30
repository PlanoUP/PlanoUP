import { ArrowRight, BadgeCheck, BellRing, CalendarCheck2, Globe } from 'lucide-react'
import type { CSSProperties } from 'react'
import { DEMO_PERSON } from '../demoData'
import { Kicker } from '../primitives'

const d = (ms: number) => ({ '--ipg-delay': `${ms}ms` }) as CSSProperties

/**
 * Hero do Impulsigo Corretor: o personagem demonstrativo num arco de luz, linhas de arquitetura
 * e cartões flutuantes com o que o produto faz (dados ilustrativos).
 */
export function CorretorHero() {
  return (
    <section className="relative overflow-hidden bg-ipg-ink pt-[112px] text-white sm:pt-[132px]">
      <div aria-hidden="true" className="ipg-grid absolute inset-0" />
      <div aria-hidden="true" className="absolute -right-[10%] -top-[20%] size-[70vw] max-w-[900px] rounded-full bg-ipg-blue/25 blur-[120px]" />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-28">
        <div className="relative z-10">
          <div className="ipg-rise" style={d(0)}>
            <Kicker dark>Impulsigo Corretor</Kicker>
          </div>
          <h1 className="ipg-rise mt-6 font-display text-[46px] leading-[0.96] font-bold tracking-[-0.045em] sm:text-[72px] lg:text-[80px]" style={d(80)}>
            Você vende imóveis.
            <span className="block text-ipg-sky">Nós elevamos a sua imagem.</span>
          </h1>
          <p className="ipg-rise mt-7 max-w-[34rem] text-[18px] leading-relaxed text-white/68 sm:text-[19.5px]" style={d(160)}>
            Sua marca, seus imóveis, seus clientes e sua gestão comercial. Tudo em uma única plataforma profissional.
          </p>
          <div className="ipg-rise mt-9 flex flex-col gap-3 sm:flex-row" style={d(240)}>
            <a href="#criar" className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 text-[16px] font-semibold text-ipg-navy transition hover:bg-ipg-ice">
              Veja como seria o seu site
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a href="#painel" className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/20 px-7 text-[16px] font-semibold text-white transition hover:bg-white/10">
              Ver o painel funcionando
            </a>
          </div>
          <ul className="ipg-rise mt-10 grid max-w-[34rem] grid-cols-3 gap-4 border-t border-white/10 pt-6 text-[13.5px] text-white/60" style={d(320)}>
            <li>
              <span className="block font-display text-[20px] font-bold text-white">Página</span>
              com a sua marca
            </li>
            <li>
              <span className="block font-display text-[20px] font-bold text-white">Funil</span>
              de clientes
            </li>
            <li>
              <span className="block font-display text-[20px] font-bold text-white">Indicadores</span>
              do que funciona
            </li>
          </ul>
        </div>

        {/* Retrato editorial */}
        <div className="relative mx-auto w-full max-w-[520px]">
          {/* Linhas de arquitetura */}
          <svg aria-hidden="true" viewBox="0 0 520 620" className="absolute inset-0 size-full text-white/12" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M40 600V250a220 220 0 0 1 440 0v350" />
            <path d="M0 600h520M80 600V270a180 180 0 0 1 360 0v330" strokeDasharray="4 8" />
            <path d="M260 20v40M20 250h40M460 250h40" />
          </svg>
          <div className="ipg-rise relative mx-auto aspect-[4/5] w-[78%]" style={d(200)}>
            <div aria-hidden="true" className="absolute inset-x-[6%] top-[6%] bottom-0 rounded-t-full bg-gradient-to-b from-ipg-sky/45 via-ipg-blue/25 to-transparent blur-2xl" />
            <div className="absolute inset-0 overflow-hidden rounded-t-full bg-gradient-to-b from-[#16305f] to-ipg-night ring-1 ring-white/15">
              <img
                src={DEMO_PERSON.photo}
                alt="Lucas Andrade, personagem demonstrativo da Impulsigo (foto criada com IA)"
                className="size-full object-cover object-top"
                fetchPriority="high"
                width={640}
                height={800}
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
