/**
 * Planos e oferta do Impulsigo Corretor (valores públicos de lançamento, iguais aos da página anterior).
 * Nada aqui cobra: a contratação é feita por contato e proposta. Cobrança automática só depois de
 * definir o provedor de pagamento e validar o fluxo.
 */
export interface Plan {
  id: 'presenca_pro' | 'corretor_premium'
  name: string
  monthly: number
  setup: number
  pitch: string
  items: { text: string; soon?: boolean }[]
  featured?: boolean
}

export const PLANS: Plan[] = [
  {
    id: 'presenca_pro',
    name: 'Presença Pro',
    monthly: 99,
    setup: 990,
    pitch: 'Para começar com uma presença profissional e organizar os contatos.',
    items: [
      { text: 'Site profissional com seu endereço' },
      { text: 'Vitrine de imóveis com filtros' },
      { text: 'Integração com WhatsApp' },
      { text: 'Funil de contatos (CRM)' },
      { text: 'Indicadores essenciais' },
    ],
  },
  {
    id: 'corretor_premium',
    name: 'Premium',
    monthly: 249,
    setup: 2490,
    pitch: 'Para quem quer apresentação premium e acompanhamento mais próximo.',
    featured: true,
    items: [
      { text: 'Tudo do Presença Pro' },
      { text: 'Painel comercial avançado' },
      { text: 'Apresentação premium: tour 360° e 3D' },
      { text: 'Acompanhamento ampliado' },
      { text: 'Relatório para proprietários', soon: true },
      { text: 'QR Codes rastreáveis para placas', soon: true },
    ],
  },
]

/**
 * Programa Fundadores Impulsigo — HIPÓTESE comercial, desligada.
 * Só aparece em produção depois de aprovação (troque `enabled` para true). Para revisar internamente,
 * abra a página com `?previa=fundadores`: a oferta aparece marcada como "prévia interna".
 * Sem contador falso nem escassez artificial: o limite é informativo e não há contagem regressiva.
 */
export const FOUNDERS_OFFER = {
  enabled: false,
  name: 'Programa Fundadores Impulsigo',
  setup: 497,
  monthly: 99,
  limit: 10,
  terms: [
    'Implantação com valor de fundador e mensalidade do Presença Pro',
    'Participação nas decisões das próximas funcionalidades',
    'Vagas limitadas a 10 corretores nesta primeira turma',
  ],
} as const

export function foundersPreviewRequested(search: string): boolean {
  return new URLSearchParams(search).get('previa') === 'fundadores'
}

export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** Comparação detalhada (aberta sob demanda). Só itens que constam nos planos acima. */
export const COMPARISON: { label: string; pro: boolean | 'soon'; premium: boolean | 'soon' }[] = [
  { label: 'Site profissional com seu endereço', pro: true, premium: true },
  { label: 'Vitrine de imóveis com filtros e página de cada imóvel', pro: true, premium: true },
  { label: 'Integração com WhatsApp', pro: true, premium: true },
  { label: 'Funil de contatos (CRM)', pro: true, premium: true },
  { label: 'Indicadores essenciais', pro: true, premium: true },
  { label: 'Painel comercial avançado', pro: false, premium: true },
  { label: 'Apresentação premium: tour 360° e 3D', pro: false, premium: true },
  { label: 'Acompanhamento ampliado', pro: false, premium: true },
  { label: 'Relatório para proprietários', pro: false, premium: 'soon' },
  { label: 'QR Codes rastreáveis para placas', pro: false, premium: 'soon' },
]

/** Detalhes comerciais exibidos junto dos planos (somente o que já foi definido). */
export const PLAN_DETAILS = [
  { title: 'A implantação inclui', text: 'Configuração da página, cadastro dos primeiros imóveis e treinamento.' },
  { title: 'Serviços adicionais', text: 'Tour 3D profissional de um imóvel específico é orçado à parte, conforme o tamanho do imóvel.' },
  { title: 'Condições', text: 'Valores de lançamento. Prazo, forma de pagamento e cancelamento ficam na proposta e no contrato — nada é cobrado automaticamente.' },
  { title: 'Suporte', text: 'Treinamento na implantação. No Premium, acompanhamento ampliado.' },
]

/**
 * WhatsApp comercial da Impulsigo (só números, com DDI). Vazio = o botão não aparece.
 * Preencha quando houver um número oficial de atendimento.
 */
export const COMMERCIAL_WHATSAPP = ''
