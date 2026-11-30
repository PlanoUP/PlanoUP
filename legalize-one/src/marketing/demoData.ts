import { Award, BadgeCheck, MapPin } from 'lucide-react'
import type { BrokerHeroFact, BrokerTemplate } from '@/broker/BrokerHeroView'
import type { BrokerAccent } from '@/broker/types'
import type { Lead, LeadStatus } from '@/dashboard/leadsApi'
import { properties as catalog } from '@/data/properties'
import { DEMO_BROKER_SLUG } from '@/demo/mode'

/**
 * Dados ILUSTRATIVOS das páginas da Impulsigo. Personagem demonstrativo (foto criada com IA), imóveis do
 * catálogo de exemplo e números fictícios — nunca dados de clientes reais.
 */
export const DEMO_PERSON = {
  name: 'Lucas Andrade',
  title: 'Corretor de imóveis',
  tagline: 'Me chama e eu te ajudo a encontrar o imóvel ideal!',
  headline: 'Especialista em imóveis residenciais e condomínios em Natal/RN',
  creci: 'CRECI 00000-F (demonstração)',
  photo: '/demo/corretor-demo-foto.webp',
  city: 'Natal',
  state: 'RN',
  years: 8,
  slug: DEMO_BROKER_SLUG,
}

export const demoProperties = catalog.slice(0, 6)

export function heroFacts(city: string, years: number | null, count: number): BrokerHeroFact[] {
  return [
    city && { icon: MapPin, text: city },
    years ? { icon: Award, text: `${years} anos de experiência` } : null,
    count ? { icon: BadgeCheck, text: `${count} imóveis disponíveis` } : null,
  ].filter(Boolean) as BrokerHeroFact[]
}

/** Paletas do personalizador: principal (fundo) + destaque. Todas legíveis com texto branco. */
export const PALETTES: { id: string; label: string; primary: string; secondary: string; accent: BrokerAccent }[] = [
  { id: 'classico', label: 'Clássico', primary: '#071b2e', secondary: '#d9b47a', accent: 'navy' },
  { id: 'oceano', label: 'Oceano', primary: '#0b2a5b', secondary: '#38bdf8', accent: 'blue' },
  { id: 'esmeralda', label: 'Esmeralda', primary: '#062e25', secondary: '#7fd1a8', accent: 'emerald' },
  { id: 'vinho', label: 'Vinho', primary: '#3b0d18', secondary: '#e8b4a0', accent: 'wine' },
  { id: 'grafite', label: 'Grafite', primary: '#14181f', secondary: '#f4c95d', accent: 'graphite' },
  { id: 'terra', label: 'Terra', primary: '#3a2512', secondary: '#e9b77a', accent: 'gold' },
]

export const TEMPLATES: { id: BrokerTemplate; name: string; tagline: string }[] = [
  { id: 'signature', name: 'SIGNATURE', tagline: 'Editorial, sofisticado e elegante.' },
  { id: 'modern', name: 'MODERN', tagline: 'Tecnológico, dinâmico e contemporâneo.' },
  { id: 'essential', name: 'ESSENTIAL', tagline: 'Clean, objetivo e focado em conversão.' },
]

const H = 3_600_000
const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * H).toISOString()

function lead(id: number, name: string, status: LeadStatus, hoursAgo: number, prop: number | null, channel: Lead['channel'] = 'form'): Lead {
  return {
    id: `demo-lead-${id}`,
    tenant_id: 'demo',
    property_id: prop === null ? null : (demoProperties[prop]?.id ?? null),
    broker_id: 'demo',
    name,
    phone: '84999990000',
    email: null,
    message: null,
    channel,
    status,
    source: 'instagram',
    page_path: null,
    referrer: null,
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    created_at: at(hoursAgo),
    updated_at: at(hoursAgo),
  } as Lead
}

/** Contatos fictícios em todas as etapas do funil. */
export function demoLeads(): Lead[] {
  return [
    lead(1, 'Carla Mendes', 'new', 0.2, 0),
    lead(2, 'Rafael Lima', 'new', 5, 2, 'visit_request'),
    lead(3, 'Juliana Costa', 'contacted', 26, 1, 'info_request'),
    lead(4, 'Marcos Silva', 'qualified', 50, 0),
    lead(5, 'Helena Duarte', 'qualified', 70, 4),
    lead(6, 'Patrícia Rocha', 'visit_scheduled', 96, 2, 'visit_request'),
    lead(7, 'Bruno Alves', 'negotiation', 150, 3),
    lead(8, 'Fernanda Dias', 'proposal', 200, 0),
    lead(9, 'Lucas Martins', 'converted', 400, 5, 'visit_request'),
    lead(10, 'Sônia Ramos', 'lost', 500, 1, 'info_request'),
  ]
}

/** Série diária fictícia e determinística (o gráfico não muda a cada visita). */
export function demoDaily(days = 30) {
  let s = 7
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296), s / 4294967296)
  const end = Date.now()
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(end - (days - 1 - i) * 86_400_000)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    const trend = 0.7 + (0.6 * i) / (days - 1)
    const visitors = Math.round((weekend ? 30 : 21) * trend + rnd() * 9)
    const contacts = Math.max(1, Math.round(visitors * (0.07 + rnd() * 0.04)))
    return { day: d.toISOString().slice(0, 10), visitors, contacts, leads: Math.round(contacts * 0.5) }
  })
}
