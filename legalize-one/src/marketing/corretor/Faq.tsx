import { Plus } from 'lucide-react'
import { Kicker, Reveal } from '../primitives'

const FAQ = [
  {
    q: 'Preciso entender de tecnologia?',
    a: 'Não. A Impulsigo monta a página com você. Depois, cadastrar um imóvel ou mover um cliente no funil é feito pelo celular, em poucos toques.',
  },
  {
    q: 'O personalizador já publica o meu site?',
    a: 'Não. Ele é só uma prévia no seu navegador. Nada é publicado e nenhuma conta é criada. Sua página só vai ao ar depois da proposta, do contrato e da sua aprovação.',
  },
  {
    q: 'Minha foto fica salva em algum lugar?',
    a: 'Não. No personalizador, a foto e a logo ficam apenas no seu navegador e somem quando você fecha a página. Na contratação, você nos envia os arquivos definitivos.',
  },
  {
    q: 'Posso usar minha própria marca e minhas cores?',
    a: 'Sim. Você escolhe um dos três modelos (Signature, Modern ou Essential) e aplica suas cores e sua logo.',
  },
  {
    q: 'Os números e as pessoas da demonstração são reais?',
    a: 'Não. O corretor "Lucas Andrade" é um personagem demonstrativo com foto criada por IA, e os imóveis, contatos e indicadores são ilustrativos.',
  },
  {
    q: 'O que está "em breve" já está incluído?',
    a: 'Não. Itens marcados como "em breve" ou "prévia" ainda não fazem parte dos planos. Eles entram quando estiverem prontos, e avisamos os clientes.',
  },
  {
    q: 'Existe fidelidade ou cobrança automática?',
    a: 'Não há cobrança automática nesta página. As condições (implantação, mensalidade e prazo) ficam na proposta e no contrato, antes de qualquer pagamento.',
  },
]

export function Faq() {
  return (
    <section id="duvidas" className="scroll-mt-16 bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="faq-titulo">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal>
          <Kicker index="10">Dúvidas</Kicker>
          <h2 id="faq-titulo" className="mt-5 font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[48px]">
            Perguntas frequentes.
          </h2>
        </Reveal>
        <Reveal>
          <div className="border-t border-ipg-navy/10">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b border-ipg-navy/10">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[17px] font-semibold text-ipg-navy [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="size-5 shrink-0 text-ipg-blue transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="-mt-2 pb-6 text-[15.5px] leading-relaxed text-ipg-mute">{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
