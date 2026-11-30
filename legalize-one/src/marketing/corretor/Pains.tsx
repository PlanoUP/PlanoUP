import { Kicker, Reveal } from '../primitives'

const PAINS = [
  {
    pain: 'Seus imóveis estão espalhados em grupos, stories e mensagens.',
    answer: 'Uma vitrine organizada, com fotos, filtros e um link para cada imóvel.',
  },
  {
    pain: 'Clientes se perdem no meio das conversas do WhatsApp.',
    answer: 'Cada contato entra num funil, com o imóvel de interesse e a origem.',
  },
  {
    pain: 'Sem uma página própria, é difícil se diferenciar.',
    answer: 'Uma página com seu nome, sua foto, seu CRECI e as regiões que você domina.',
  },
  {
    pain: 'Você não sabe o que realmente traz cliente.',
    answer: 'Indicadores simples: visitantes, imóveis mais vistos e de onde veio cada contato.',
  },
]

/** Dores do corretor autônomo → o que muda (lista editorial, sem cartões). */
export function Pains() {
  return (
    <section id="por-que" className="bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="dores-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="02">O dia a dia de quem vende sozinho</Kicker>
          <h2 id="dores-titulo" className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            Talento você já tem. Falta a estrutura.
          </h2>
        </Reveal>
        <ol className="mt-10 sm:mt-14 border-t border-ipg-navy/10">
          {PAINS.map((p, i) => (
            <Reveal as="li" key={p.pain} delay={i * 70} className="grid gap-2 border-b border-ipg-navy/10 py-5 sm:gap-3 sm:py-8 md:grid-cols-[48px_1fr_1fr] md:gap-10">
                <span className="font-display text-[14px] text-ipg-navy/70 tabular-nums">0{i + 1}</span>
                <p className="font-display text-[19px] leading-snug font-semibold tracking-[-0.02em] text-ipg-navy/60 sm:text-[26px]">{p.pain}</p>
                <p className="flex gap-3 text-[16.5px] leading-relaxed text-ipg-navy">
                  <span aria-hidden="true" className="mt-[11px] h-px w-6 shrink-0 bg-ipg-blue" />
                  {p.answer}
                </p>
              </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
