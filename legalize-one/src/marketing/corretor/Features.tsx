import { BarChart3, Bell, CalendarCheck, FileSignature, Globe, History, LayoutGrid, Link2, MessageCircle, QrCode, Rotate3d, ScrollText, Smartphone, Wallet, Workflow, type LucideIcon } from 'lucide-react'
import { Kicker, Reveal, Soon } from '../primitives'

const AVAILABLE: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Globe, title: 'Página profissional', text: 'Seu nome, foto, CRECI, especialidades e regiões.' },
  { icon: LayoutGrid, title: 'Vitrine de imóveis', text: 'Busca e filtros por tipo, finalidade e quartos.' },
  { icon: Link2, title: 'Link de cada imóvel', text: 'Para mandar no WhatsApp e no Instagram.' },
  { icon: MessageCircle, title: 'WhatsApp em todo lugar', text: 'O cliente chama já com o imóvel na mensagem.' },
  { icon: Workflow, title: 'Funil de contatos', text: 'Do primeiro contato ao fechamento, em etapas.' },
  { icon: Bell, title: 'Lembretes de retorno', text: 'Quem espera resposta aparece primeiro.' },
  { icon: FileSignature, title: 'Propostas registradas', text: 'Valor e situação de cada proposta.' },
  { icon: History, title: 'Histórico do cliente', text: 'Cada mudança de etapa fica registrada.' },
  { icon: BarChart3, title: 'Indicadores', text: 'Visitantes, imóveis mais vistos e origem.' },
  { icon: Smartphone, title: 'Tudo pelo celular', text: 'Cadastre imóveis e atenda pelo telefone.' },
  { icon: Rotate3d, title: 'Tour 360° e 3D', text: 'Apresentação premium de imóveis (plano Premium).' },
  { icon: CalendarCheck, title: 'Visitas no funil', text: 'A etapa "visita agendada" organiza a semana.' },
]

const SOON: { icon: LucideIcon; title: string }[] = [
  { icon: QrCode, title: 'QR Codes rastreáveis para placas' },
  { icon: ScrollText, title: 'Relatório para proprietários' },
  { icon: Wallet, title: 'Controle financeiro de comissões' },
  { icon: LayoutGrid, title: 'Posts prontos para divulgação' },
]

/** Recursos: o que já existe e o que está planejado (separados, sem apresentar futuro como pronto). */
export function Features() {
  return (
    <section className="bg-white py-16 sm:py-24 lg:py-32" aria-labelledby="recursos-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="06">Recursos</Kicker>
          <h2 id="recursos-titulo" className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            O que já vem na plataforma.
          </h2>
        </Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-7 sm:mt-14 sm:gap-x-10 sm:gap-y-9 lg:grid-cols-4">
          {AVAILABLE.map((f, i) => (
            <Reveal as="li" key={f.title} delay={(i % 4) * 60} className="border-t border-ipg-navy/10 pt-5">
                <f.icon className="size-5 text-ipg-blue" strokeWidth={1.8} aria-hidden="true" />
                <p className="mt-3 font-display text-[16px] leading-tight font-bold tracking-[-0.01em] sm:text-[18px]">{f.title}</p>
                <p className="mt-1 text-[14px] leading-snug text-ipg-mute sm:text-[14.5px] sm:leading-relaxed">{f.text}</p>
              </Reveal>
          ))}
        </ul>
        <Reveal className="mt-16 rounded-[24px] bg-ipg-paper p-6 sm:p-8">
          <p className="flex flex-wrap items-center gap-3 font-display text-[20px] font-bold">
            No roteiro <Soon />
          </p>
          <p className="mt-1 text-[14.5px] text-ipg-mute">Ainda não fazem parte dos planos. Avisamos quem já é cliente quando entrarem.</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SOON.map((f) => (
              <li key={f.title} className="flex items-center gap-3 text-[14.5px] text-ipg-navy/70">
                <f.icon className="size-4 shrink-0 text-ipg-mute" aria-hidden="true" />
                {f.title}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
