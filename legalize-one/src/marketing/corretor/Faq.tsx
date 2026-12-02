import { Plus } from 'lucide-react'
import { PLANS } from '../offer'
import { Kicker, Reveal } from '../primitives'

const FAQ: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: 'Sobre a plataforma',
    items: [
      { q: 'Preciso entender de tecnologia?', a: 'Não. A Impulsigo monta a página com você. Depois, cadastrar um imóvel ou mover um cliente no funil é feito pelo celular, em poucos toques.' },
      {
        q: 'Funciona pelo celular?',
        a: 'Sim. A página, o catálogo e o painel foram feitos para o celular. O painel pode ficar na tela inicial como um app (no Android pelo Chrome; no iPhone pelo Safari, em “Adicionar à Tela de Início”).',
      },
      { q: 'Posso usar minha marca, minhas cores e minha foto?', a: 'Sim. Você escolhe um dos três modelos (Signature, Modern ou Essential) e aplica sua foto, suas cores e sua logo.' },
      {
        q: 'Como cadastro meus imóveis?',
        a: 'Pelo painel, no celular ou no computador: fotos, valor, características e se o endereço aparece ou não. Na implantação cadastramos os primeiros imóveis com você.',
      },
      {
        q: 'Quantos imóveis e fotos posso cadastrar?',
        a: `No ${PLANS[0].name}, até ${PLANS[0].maxProperties} imóveis ativos com ${PLANS[0].maxPhotos} fotos cada; no ${PLANS[1].name} e no ${PLANS[2].name}, até ${PLANS[1].maxProperties} imóveis com ${PLANS[1].maxPhotos} fotos. Imóveis arquivados não contam, e as fotos são otimizadas automaticamente para carregar rápido no celular.`,
      },
      {
        q: 'Posso usar um domínio próprio (seunome.com.br)?',
        a: 'Sim. Nos planos Pro e 360°, a conexão com o seu domínio próprio está incluída. O registro do domínio é feito em seu nome e cobrado à parte.',
      },
      {
        q: 'Posso contratar só o CRM, sem site?',
        a: 'Sim. O CRM Essencial organiza seus clientes em um funil, com agenda, ficha do negócio, importação de planilha e lembretes de acompanhamento. Você cria a conta pelo site e a Impulsigo ativa depois da confirmação do pagamento.',
      },
      {
        q: 'O CRM manda mensagens no WhatsApp sozinho?',
        a: 'Não. Hoje o CRM lembra quem precisa de retorno e prepara a mensagem; você revisa e envia pelo seu próprio WhatsApp. A integração com o WhatsApp oficial está em desenvolvimento.',
      },
      { q: 'Preciso contratar hospedagem?', a: 'Não. A página e o painel ficam na infraestrutura da Impulsigo, então você não precisa contratar servidor nem hospedagem.' },
    ],
  },
  {
    group: 'Contratação e valores',
    items: [
      {
        q: 'Como funcionam a implantação e a mensalidade?',
        a: 'A implantação é paga uma vez, na contratação, e inclui a configuração da página, o cadastro dos primeiros imóveis e o treinamento. A mensalidade mantém tudo funcionando. Os valores estão na seção de planos; a forma de pagamento fica na proposta.',
      },
      {
        q: 'Posso cancelar?',
        a: 'As condições de prazo e cancelamento ficam na proposta e no contrato, que você recebe antes de qualquer pagamento. Não há cobrança automática nesta página.',
      },
      {
        q: 'Quanto tempo leva a implantação?',
        a: 'O prazo é combinado na proposta e depende do envio dos seus materiais (foto, logo e imóveis). A página só vai ao ar depois da sua aprovação.',
      },
      { q: 'Que suporte eu tenho?', a: 'Suporte técnico e treinamento na implantação em todos os planos. No Pro e no 360°, atendimento prioritário; no 360°, também acompanhamento comercial. O canal de atendimento é combinado na proposta.' },
      {
        q: 'A plataforma recebe atualizações?',
        a: 'Sim, melhorias e correções entram sem você precisar reinstalar nada. Itens marcados como “em breve” ainda não fazem parte dos planos; avisamos os clientes quando estiverem prontos.',
      },
    ],
  },
  {
    group: 'Dados e transparência',
    items: [
      {
        q: 'De quem são os dados dos meus clientes?',
        a: 'Seus. Você pode exportar contatos e imóveis em planilha quando quiser. O acesso ao painel é por login, cada conta só enxerga os próprios dados e o tratamento segue a política de privacidade (LGPD).',
      },
      {
        q: 'O personalizador publica o meu site ou guarda a minha foto?',
        a: 'Não. Ele é só uma prévia no seu navegador: nada é publicado, nenhuma conta é criada e a foto e a logo não saem do seu aparelho.',
      },
      {
        q: 'Os números e as pessoas da demonstração são reais?',
        a: 'Não. O corretor “Lucas Andrade” é um personagem demonstrativo com foto criada por IA, e os imóveis, contatos e indicadores são ilustrativos.',
      },
    ],
  },
]

export function Faq() {
  return (
    <section id="duvidas" className="scroll-mt-16 bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="faq-titulo">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal>
          <Kicker index="09">Dúvidas</Kicker>
          <h2 id="faq-titulo" className="mt-5 font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[48px]">
            Perguntas frequentes.
          </h2>
          <p className="mt-4 max-w-xs text-[15.5px] leading-relaxed text-ipg-mute">
            Não encontrou o que procurava?{' '}
            <a href="#contratar" className="font-semibold text-ipg-blue underline-offset-4 hover:underline">
              Fale com a Impulsigo
            </a>
            .
          </p>
        </Reveal>
        <Reveal>
          {FAQ.map((g) => (
          <div key={g.group} className="mb-8 last:mb-0">
          <h3 className="text-[12.5px] font-bold tracking-[0.16em] text-ipg-blue uppercase">{g.group}</h3>
          <div className="mt-2 border-t border-ipg-navy/10">
            {g.items.map((f) => (
              <details key={f.q} className="group border-b border-ipg-navy/10">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[16.5px] font-semibold text-ipg-navy [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="size-5 shrink-0 text-ipg-blue transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="-mt-2 pb-6 text-[15.5px] leading-relaxed text-ipg-mute">{f.a}</p>
              </details>
            ))}
          </div>
          </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
