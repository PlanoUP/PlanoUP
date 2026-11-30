import { PLANS as ENTITLEMENTS } from '@/lib/entitlements'

/**
 * Planos e oferta do Impulsigo Corretor (valores públicos definidos em 30/11/2026; implantação gratuita).
 * Nada aqui cobra: a contratação é feita por contato e proposta. Cobrança automática só depois de
 * definir o provedor de pagamento e validar o fluxo.
 * Limites vêm de `lib/entitlements` (o mesmo que o painel usa); preços e limites são conferidos
 * contra a migration 0015 pelo teste `plans.test.ts`.
 */
export interface Plan {
  id: 'presenca_pro' | 'corretor_premium'
  name: string
  monthly: number
  setup: number
  /** Imóveis ativos e fotos por imóvel (validados no banco). */
  maxProperties: number
  maxPhotos: number
  pitch: string
  items: { text: string; soon?: boolean }[]
  featured?: boolean
  /** Selo comercial ao lado do nome do plano. */
  badge?: string
}

export const PLANS: Plan[] = [
  {
    id: 'presenca_pro',
    name: 'Presença Pro',
    monthly: 69.9,
    setup: 0,
    maxProperties: ENTITLEMENTS.presenca_pro.limits.max_properties ?? 0,
    maxPhotos: ENTITLEMENTS.presenca_pro.limits.max_photos_per_property ?? 0,
    pitch: 'Para começar com uma presença profissional e organizar os contatos.',
    items: [
      { text: 'Até 50 imóveis, com 20 fotos cada' },
      { text: 'Site personalizado, com seu endereço e sua identidade visual' },
      { text: 'Catálogo com filtros e página exclusiva para cada imóvel' },
      { text: 'Cartão de visita digital com QR Code' },
      { text: 'CRM, funil de contatos e agenda de visitas' },
      { text: 'Imóveis em destaque, WhatsApp e indicadores de acesso' },
      { text: 'Hospedagem, certificado SSL e suporte técnico' },
    ],
  },
  {
    id: 'corretor_premium',
    name: 'Premium',
    monthly: 119.9,
    setup: 0,
    maxProperties: ENTITLEMENTS.corretor_premium.limits.max_properties ?? 0,
    maxPhotos: ENTITLEMENTS.corretor_premium.limits.max_photos_per_property ?? 0,
    pitch: 'Para quem quer apresentação premium e acompanhamento mais próximo.',
    featured: true,
    badge: 'Melhor custo-benefício',
    items: [
      { text: 'Tudo do Presença Pro' },
      { text: 'Até 150 imóveis, com 30 fotos cada' },
      { text: 'Conexão com domínio próprio' },
      { text: 'QR Code por imóvel e vídeos nos anúncios' },
      { text: 'Painel comercial avançado' },
      { text: 'Apresentação premium: tour 360° e 3D' },
      { text: 'Acompanhamento ampliado e suporte prioritário' },
      { text: 'Relatório para proprietários', soon: true },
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

export const brl = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })

/** Comparação detalhada (aberta sob demanda). Só itens que constam nos planos acima. */
export const COMPARISON: { label: string; pro: boolean | 'soon'; premium: boolean | 'soon' }[] = [
  { label: 'Site profissional personalizado, com seu endereço', pro: true, premium: true },
  { label: 'Identidade visual própria (logo e cores)', pro: true, premium: true },
  { label: 'Catálogo com filtros e página exclusiva por imóvel', pro: true, premium: true },
  { label: 'Imóveis em destaque', pro: true, premium: true },
  { label: 'Integração com WhatsApp', pro: true, premium: true },
  { label: 'Cartão de visita digital com QR Code e contato para salvar', pro: true, premium: true },
  { label: 'Painel de gerenciamento, também pelo celular', pro: true, premium: true },
  { label: 'CRM, funil de contatos e controle de clientes', pro: true, premium: true },
  { label: 'Agenda de visitas e retornos', pro: true, premium: true },
  { label: 'Indicadores de acessos e contatos', pro: true, premium: true },
  { label: 'Fotos otimizadas automaticamente', pro: true, premium: true },
  { label: 'Hospedagem e certificado SSL', pro: true, premium: true },
  { label: 'Suporte técnico', pro: true, premium: true },
  { label: 'Conexão com domínio próprio (registro à parte)', pro: false, premium: true },
  { label: 'QR Code individual por imóvel', pro: false, premium: true },
  { label: 'Vídeos nos anúncios (YouTube ou Vimeo)', pro: false, premium: true },
  { label: 'Painel comercial avançado', pro: false, premium: true },
  { label: 'Apresentação premium: tour 360° e 3D', pro: false, premium: true },
  { label: 'Acompanhamento ampliado', pro: false, premium: true },
  { label: 'Suporte prioritário', pro: false, premium: true },
  { label: 'Relatório para proprietários', pro: false, premium: 'soon' },
]

/** Detalhes comerciais exibidos junto dos planos (somente o que já foi definido). */
export const PLAN_DETAILS = [
  { title: 'A implantação gratuita inclui', text: 'Configuração da página, cadastro dos primeiros imóveis e treinamento.' },
  { title: 'Serviços adicionais', text: 'Registro de domínio próprio, desenvolvimento exclusivo e produção de tour 3D de um imóvel são cobrados à parte.' },
  { title: 'Condições', text: 'Prazo, forma de pagamento e cancelamento ficam na proposta e no contrato, sem cobrança automática.' },
  { title: 'Suporte', text: 'Suporte técnico e treinamento nos dois planos. No Premium, atendimento prioritário e acompanhamento ampliado.' },
]

/**
 * WhatsApp comercial da Impulsigo (só números, com DDI). Vazio = o botão não aparece.
 * Preencha quando houver um número oficial de atendimento.
 */
export const COMMERCIAL_WHATSAPP = ''
