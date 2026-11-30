import { Kicker, Reveal } from '../primitives'

const STEPS = [
  { title: 'Você pede a página', text: 'Pelo formulário, com os textos que montou no personalizador (opcional).' },
  { title: 'Conversa de 20 minutos', text: 'Pelo WhatsApp ou vídeo: entendemos sua região, seu nicho e o plano certo.' },
  { title: 'Proposta e contrato', text: 'Valores por escrito. Nada é cobrado antes do seu aceite.' },
  { title: 'Seus materiais', text: 'Foto, logo, CRECI e os primeiros imóveis. Ajudamos a organizar.' },
  { title: 'Montagem da página', text: 'Configuramos modelo, cores, textos e a vitrine de imóveis.' },
  { title: 'Sua aprovação', text: 'Você revisa tudo antes. A página só vai ao ar quando você aprovar.' },
  { title: 'No ar + treinamento', text: 'Mostramos o painel, o funil e os indicadores no seu celular.' },
]

/** Como funciona a contratação (sem cadastro automático nem cobrança na página). */
export function HowItWorks() {
  return (
    <section className="bg-ipg-ink py-24 text-white sm:py-32" aria-labelledby="como-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="09" dark>
            Como funciona
          </Kicker>
          <h2 id="como-titulo" className="mt-5 max-w-[18ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            Do pedido à página no ar, com você aprovando.
          </h2>
        </Reveal>
        <ol className="relative mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={(i % 4) * 70}>
              <li className="relative border-t border-white/12 pt-6">
                <span aria-hidden="true" className="absolute -top-[5px] left-0 size-[9px] rounded-full bg-ipg-sky shadow-[0_0_0_4px_rgb(56_189_248/0.15)]" />
                <span className="font-display text-[13px] text-white/40 tabular-nums">Passo {i + 1}</span>
                <p className="mt-2 font-display text-[20px] font-bold tracking-[-0.01em]">{s.title}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">{s.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
