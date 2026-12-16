import type { LeadInput, PropertyInput } from './types.ts'

/** Fotos de exemplo (Pexels, licença livre), servidas pelo próprio app em /exemplos. */
export const EXAMPLE_PHOTOS: string[][] = [
  ['casa-fachada', 'casa-sala', 'casa-cozinha', 'casa-quarto'],
  ['apto-predio', 'casa-sala', 'casa-quarto'],
  ['casa-jardim', 'casa-cozinha'],
]
export const examplePhoto = (name: string, thumb = false) => `/exemplos/${name}${thumb ? '-640' : ''}.webp`

/**
 * Dados de exemplo, todos fictícios (nomes inventados, telefones 0000), usados na demonstração e no
 * botão "Carregar exemplos" da conta. Na conta, ficam marcados e saem com "Remover exemplos".
 */
export const EXAMPLE_PROPERTIES: PropertyInput[] = [
  {
    title: 'Casa 3 quartos com quintal',
    type: 'casa',
    purpose: 'venda',
    neighborhood: 'Centro',
    city: 'Parnamirim',
    price: 285000,
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    area: 110,
    notes: 'Exemplo. Aceita financiamento. Documentação em dia.',
    state: 'disponivel',
  },
  {
    title: 'Apartamento 2 quartos perto da praia',
    type: 'apartamento',
    purpose: 'venda',
    neighborhood: 'Ponta Negra',
    city: 'Natal',
    price: 420000,
    bedrooms: 2,
    bathrooms: 2,
    parking: 1,
    area: 68,
    notes: 'Exemplo. Condomínio com piscina.',
    state: 'reservado',
  },
  {
    title: 'Casa em condomínio com jardim',
    type: 'casa-condominio',
    purpose: 'venda',
    neighborhood: 'Nova Parnamirim',
    city: 'Parnamirim',
    price: 520000,
    bedrooms: 3,
    bathrooms: 3,
    parking: 2,
    area: 180,
    notes: 'Exemplo. Condomínio fechado com área verde.',
    state: 'disponivel',
  },
]

const at = (now: Date, days: number, hour = 9) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, 0, 0)
  return d.toISOString()
}

/** `interest`: índices de EXAMPLE_PROPERTIES de interesse do contato. */
export function exampleLeads(now: Date): (LeadInput & { interest: number[]; lastDays: number | null })[] {
  return [
    {
      name: 'Mariana Alves (exemplo)',
      phone: '84900000001',
      source: 'Instagram',
      stage: 'visita',
      temperature: 'quente',
      value: 285000,
      notes: 'Quer mudar até março. Tem carta de crédito aprovada.',
      nextAt: at(now, -1, 10),
      interest: [0],
      lastDays: 2,
    },
    {
      name: 'Roberto Lima (exemplo)',
      phone: '84900000002',
      source: 'Indicação',
      stage: 'proposta',
      temperature: 'quente',
      value: 420000,
      notes: 'Proposta de R$ 400 mil à vista. Aguardando proprietário.',
      nextAt: at(now, 0, 11),
      interest: [1],
      lastDays: 1,
    },
    {
      name: 'Juliana Costa (exemplo)',
      phone: '84900000003',
      source: 'Portal de anúncios',
      stage: 'novo',
      temperature: 'morno',
      value: null,
      notes: null,
      nextAt: null,
      interest: [0],
      lastDays: null,
    },
    {
      name: 'Pedro Henrique (exemplo)',
      phone: '84900000004',
      source: 'Placa no imóvel',
      stage: 'contato',
      temperature: 'morno',
      value: 520000,
      notes: 'Quer casa com quintal para os filhos. Pediu fotos do jardim.',
      nextAt: at(now, 0, 16),
      interest: [2],
      lastDays: 3,
    },
    {
      name: 'Fernanda Rocha (exemplo)',
      phone: '84900000005',
      source: 'Facebook',
      stage: 'negociacao',
      temperature: 'quente',
      value: 285000,
      notes: 'Negociando entrada menor.',
      nextAt: at(now, 2, 9),
      interest: [0],
      lastDays: 1,
    },
    {
      name: 'Carlos Eduardo (exemplo)',
      phone: '84900000006',
      source: 'Indicação',
      stage: 'frio',
      temperature: 'frio',
      value: null,
      notes: 'Adiou a compra para o ano que vem.',
      nextAt: at(now, 25, 9),
      interest: [],
      lastDays: 5,
    },
    {
      name: 'Patrícia Melo (exemplo)',
      phone: '84900000007',
      source: 'Instagram',
      stage: 'fechado',
      temperature: 'quente',
      value: 310000,
      notes: 'Comprou casa no Centro. Pedir indicação em 30 dias.',
      nextAt: null,
      interest: [],
      lastDays: 10,
    },
    {
      name: 'André Santos (exemplo)',
      phone: '84900000008',
      source: 'Portal de anúncios',
      stage: 'contato',
      temperature: 'frio',
      value: null,
      notes: null,
      nextAt: at(now, -3, 9),
      interest: [1],
      lastDays: 6,
    },
  ]
}
