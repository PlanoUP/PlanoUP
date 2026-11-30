import { Kicker, Reveal } from '../primitives'

const STEPS = [
  { title: 'Você pede a página', text: 'Pelo formulário. Se quiser, envie junto a prévia que montou no personalizador.' },
  { title: 'Conversa e proposta', text: 'Entendemos sua região e seu nicho e enviamos a proposta por escrito.' },
  { title: 'Contrato e materiais', text: 'Você assina e envia foto, logo e os primeiros imóveis. Nada é cobrado antes do aceite.' },
  { title: 'Montagem e sua aprovação', text: 'Configuramos modelo, cores e vitrine. A página só vai ao ar quando você aprovar.' },
  { title: 'No ar, com treinamento', text: 'Mostramos o painel, o funil e os indicadores no seu celular.' },
]

/** Como funciona a contratação (sem cadastro automático nem cobrança na página). */
export function HowItWorks() {
  return (
    <section id="como-contratar" className="bg-ipg-ink py-16 text-white sm:py-24 lg:py-28" aria-labelledby="como-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="08" dark>
            Como contratar
          </Kicker>
          <h2 id="como-titulo" className="mt-5 max-w-[18ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            Cinco passos, com a sua aprovação em cada um.
          </h2>
        </Reveal>
        <ol className="relative mt-10 grid gap-x-8 gap-y-7 sm:mt-14 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={(i % 4) * 70} className="relative border-t border-white/12 pt-6">
                <span aria-hidden="true" className="absolute -top-[5px] left-0 size-[9px] rounded-full bg-ipg-sky shadow-[0_0_0_4px_rgb(56_189_248/0.15)]" />
                <span className="font-display text-[13px] text-white/60 tabular-nums">Passo {i + 1}</span>
                <p className="mt-2 font-display text-[20px] font-bold tracking-[-0.01em]">{s.title}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">{s.text}</p>
              </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
