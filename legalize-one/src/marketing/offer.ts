import { PLANS as ENTITLEMENTS } from '@/lib/entitlements'

/**
 * Planos e oferta do Impulsigo Corretor — Tabela Comercial 2026 (definida em 02/12/2026).
 * Nada aqui cobra: a contratação é feita por contato e proposta. Cobrança automática só depois de
 * definir o provedor de pagamento e validar o fluxo.
 * Limites vêm de `lib/entitlements` (o mesmo que o painel usa); preços e limites são conferidos
 * contra a migration 0017 pelo teste `plans.test.ts`. Os códigos (`presenca_pro`, `corretor_premium`)
 * são os antigos, mantidos para não mexer em contas já cadastradas.
 */
export interface Plan {
  id: 'presenca_pro' | 'corretor_premium' | 'corretor_360'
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

/** Planos que o cliente contrata pelo cadastro do site (o 360° envolve serviço de marketing: segue por conversa). */
export const SELF_SIGNUP_PLANS: ReadonlyArray<Plan['id']> = ['presenca_pro', 'corretor_premium']

export const PLANS: Plan[] = [
  {
    id: 'presenca_pro',
    name: 'Impulsigo Start',
    monthly: ENTITLEMENTS.presenca_pro.price!.monthly,
    setup: ENTITLEMENTS.presenca_pro.price!.setup,
    maxProperties: ENTITLEMENTS.presenca_pro.limits.max_properties ?? 0,
    maxPhotos: ENTITLEMENTS.presenca_pro.limits.max_photos_per_property ?? 0,
    pitch: 'Presença digital profissional.',
    items: [
      { text: 'Site profissional personalizado' },
      { text: 'Apresentação de imóveis: até 50, com 20 fotos cada' },
      { text: 'Integração com WhatsApp' },
      { text: 'Captação de clientes pelo site' },
      { text: 'Cartão de visita digital com QR Code' },
      { text: 'Hospedagem e suporte' },
    ],
  },
  {
    id: 'corretor_premium',
    name: 'Impulsigo Pro',
    monthly: ENTITLEMENTS.corretor_premium.price!.monthly,
    setup: ENTITLEMENTS.corretor_premium.price!.setup,
    maxProperties: ENTITLEMENTS.corretor_premium.limits.max_properties ?? 0,
    maxPhotos: ENTITLEMENTS.corretor_premium.limits.max_photos_per_property ?? 0,
    pitch: 'Estrutura completa para vender mais.',
    featured: true,
    badge: 'Mais escolhido',
    items: [
      { text: 'Site imobiliário completo, com domínio próprio' },
      { text: 'Catálogo interativo: até 150 imóveis, 30 fotos cada, vídeos, tour 360° e 3D' },
      { text: 'Painel administrativo' },
      { text: 'CRM integrado' },
      { text: 'Funil de vendas e agenda de visitas' },
      { text: 'Dashboard gerencial' },
      { text: 'Hospedagem e suporte prioritário' },
    ],
  },
  {
    id: 'corretor_360',
    name: 'Impulsigo 360°',
    monthly: ENTITLEMENTS.corretor_360.price!.monthly,
    setup: ENTITLEMENTS.corretor_360.price!.setup,
    maxProperties: ENTITLEMENTS.corretor_360.limits.max_properties ?? 0,
    maxPhotos: ENTITLEMENTS.corretor_360.limits.max_photos_per_property ?? 0,
    pitch: 'Marketing, tecnologia e gestão.',
    items: [
      { text: 'Todos os recursos do plano Pro' },
      { text: 'Gestão de tráfego pago (verba dos anúncios paga pelo cliente)' },
      { text: '8 criativos mensais' },
      { text: '4 vídeos mensais' },
      { text: 'Estratégia de marketing' },
      { text: 'Relatório de desempenho' },
      { text: 'Acompanhamento comercial' },
    ],
  },
]

/**
 * Programa Fundadores Impulsigo — condição decidida em 14/12/2026: plano Pro com implantação de
 * R$ 597 (em vez de R$ 1.197) e a mensalidade normal do Pro. Continua desligada na página pública:
 * só aparece com `enabled: true` ou, para revisão interna, com `?previa=fundadores` ("prévia interna").
 * Sem contador falso nem escassez artificial: o limite é informativo e não há contagem regressiva.
 */
export const FOUNDERS_OFFER = {
  enabled: false,
  name: 'Programa Fundadores Impulsigo',
  plan: 'corretor_premium' as const,
  setup: 597,
  monthly: ENTITLEMENTS.corretor_premium.price!.monthly,
  limit: 10,
  terms: [
    'Plano Impulsigo Pro completo',
    'Implantação de fundador: R$ 597, em vez de R$ 1.197',
    'Participação nas decisões das próximas funcionalidades',
    'Vagas limitadas a 10 corretores nesta primeira turma',
  ],
}

export function foundersPreviewRequested(search: string): boolean {
  return new URLSearchParams(search).get('previa') === 'fundadores'
}

export const brl = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })

/**
 * CRM avulso (sem site). Essencial à venda; Connect e Intelligence são propostas: aparecem como
 * "em breve", sem preço vendável, até o WhatsApp oficial e a IA estarem operando.
 */
export interface CrmPlan {
  id: 'crm_essencial' | 'crm_connect' | 'crm_intelligence'
  name: string
  monthly: number
  pitch: string
  items: string[]
  available: boolean
}

/** Mostrar Connect e Intelligence como "em breve" na página (false = só o Essencial aparece). */
export const SHOW_UPCOMING_CRM = true

export const CRM_PLANS: CrmPlan[] = [
  {
    id: 'crm_essencial',
    name: 'CRM Essencial',
    monthly: ENTITLEMENTS.crm_essencial.price!.monthly,
    pitch: 'Organize clientes e negociações, sem precisar de site.',
    available: true,
    items: [
      'Funil comercial em etapas, no celular e no computador',
      'Ficha do cliente com histórico, etiquetas e faixa de investimento',
      'Agenda de visitas, tarefas e retornos',
      'Dashboard comercial com números reais',
      'Follow-up assistido: o sistema lembra e prepara a mensagem; você envia pelo seu WhatsApp',
      'Importação de contatos por planilha (CSV)',
    ],
  },
  {
    id: 'crm_connect',
    name: 'CRM Connect',
    monthly: ENTITLEMENTS.crm_connect.price!.monthly,
    pitch: 'WhatsApp oficial dentro do CRM.',
    available: false,
    items: ['Tudo do Essencial', 'WhatsApp oficial integrado', 'Central de atendimento', 'Histórico de conversas'],
  },
  {
    id: 'crm_intelligence',
    name: 'CRM Intelligence',
    monthly: ENTITLEMENTS.crm_intelligence.price!.monthly,
    pitch: 'Assistente de IA que atende, qualifica e acompanha.',
    available: false,
    items: ['Tudo do Connect', 'Atendimento e qualificação com IA', 'Recomendação de imóveis do seu catálogo', 'Agendamento de visitas'],
  },
]

/** Comparação detalhada (aberta sob demanda). Só itens que constam nos planos acima. */
export type Included = boolean | 'soon'
export const COMPARISON: { label: string; start: Included; pro: Included; p360: Included }[] = [
  { label: 'Site profissional personalizado, com seu endereço', start: true, pro: true, p360: true },
  { label: 'Identidade visual própria (logo e cores)', start: true, pro: true, p360: true },
  { label: 'Catálogo com filtros e página exclusiva por imóvel', start: true, pro: true, p360: true },
  { label: 'Integração com WhatsApp', start: true, pro: true, p360: true },
  { label: 'Captação de clientes pelo site', start: true, pro: true, p360: true },
  { label: 'Cartão de visita digital com QR Code e contato para salvar', start: true, pro: true, p360: true },
  { label: 'Fotos otimizadas automaticamente', start: true, pro: true, p360: true },
  { label: 'Hospedagem e certificado SSL', start: true, pro: true, p360: true },
  { label: 'Suporte técnico', start: true, pro: true, p360: true },
  { label: 'Conexão com domínio próprio (registro à parte)', start: false, pro: true, p360: true },
  { label: 'Catálogo interativo: vídeos, tour 360° e 3D', start: false, pro: true, p360: true },
  { label: 'QR Code individual por imóvel', start: false, pro: true, p360: true },
  { label: 'Painel administrativo completo, também pelo celular', start: false, pro: true, p360: true },
  { label: 'CRM integrado e funil de vendas', start: false, pro: true, p360: true },
  { label: 'Agenda de visitas e retornos', start: false, pro: true, p360: true },
  { label: 'Dashboard gerencial', start: false, pro: true, p360: true },
  { label: 'Suporte prioritário', start: false, pro: true, p360: true },
  { label: 'Gestão de tráfego pago (verba à parte)', start: false, pro: false, p360: true },
  { label: '8 criativos e 4 vídeos por mês', start: false, pro: false, p360: true },
  { label: 'Estratégia de marketing e relatório de desempenho', start: false, pro: false, p360: true },
  { label: 'Acompanhamento comercial', start: false, pro: false, p360: true },
]

/** Detalhes comerciais exibidos junto dos planos (somente o que já foi definido). */
export const PLAN_DETAILS = [
  { title: 'A implantação inclui', text: 'Configuração do site, cadastro dos primeiros imóveis e treinamento. É paga uma vez, na contratação.' },
  { title: 'Verba de anúncios', text: 'No 360°, a gestão de tráfego não inclui o valor investido nos anúncios, que você paga direto à plataforma (Meta ou Google).' },
  { title: 'Serviços adicionais', text: 'Registro de domínio próprio, desenvolvimento exclusivo e produção de tour 3D de um imóvel são cobrados à parte.' },
  { title: 'Condições', text: 'Prazo, forma de pagamento e cancelamento ficam na proposta e no contrato, sem cobrança automática.' },
]

/**
 * WhatsApp comercial da Impulsigo (só números, com DDI). Vazio = o botão não aparece.
 */
export const COMMERCIAL_WHATSAPP = '5584999588850'

/** Link do WhatsApp comercial com a mensagem já escrita; null quando não há número. */
export function commercialWhatsappUrl(plan?: string, name?: string): string | null {
  if (!COMMERCIAL_WHATSAPP) return null
  const who = name?.trim() ? ` Sou ${name.trim()}.` : ''
  const what = plan?.trim() ? ` Tenho interesse no ${plan.trim()}.` : ' Quero saber mais sobre o Impulsigo Corretor.'
  return `https://wa.me/${COMMERCIAL_WHATSAPP}?text=${encodeURIComponent(`Olá! Vim pelo site da Impulsigo.${who}${what}`)}`
}
