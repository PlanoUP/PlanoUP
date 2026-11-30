import { properties as catalog } from '@/data/properties'
import { tours } from '@/data/tours'
import { DEMO_BROKER_SLUG } from './mode'

/**
 * Dados FICTÍCIOS da demonstração: um corretor autônomo (Lucas Andrade) com imóveis, contatos em
 * todas as etapas do funil e indicadores. Tudo é identificado como demonstração e nada vai ao banco.
 * Os imóveis vêm do catálogo de exemplo do projeto (src/data), com fotos, tour 360° e modelo 3D.
 */

export const DEMO = {
  tenantId: '00000000-0000-4000-8000-00000000d001',
  brokerId: '00000000-0000-4000-8000-00000000d002',
  userId: '00000000-0000-4000-8000-00000000d003',
  slug: DEMO_BROKER_SLUG,
  accountSlug: 'lucas-andrade-demo',
  name: 'Lucas Andrade',
  email: 'lucas.andrade@demonstracao.invalid',
}

export type Row = Record<string, unknown>
export type Tables = Record<string, Row[]>

const DAY = 86_400_000
const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString()

/** Gerador determinístico (os números não mudam a cada recarga). */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function buildProperties(): { rows: Row[]; media: Row[] } {
  const rows: Row[] = []
  const media: Row[] = []
  catalog.slice(0, 8).forEach((p, i) => {
    const id = `00000000-0000-4000-8000-0000000d01${String(i + 10)}`
    const tour = p.tourEnabled && p.tourId ? (tours.find((t) => t.id === p.tourId) ?? null) : null
    const status = i === 7 ? 'draft' : i === 6 ? 'sold' : 'published'
    rows.push({
      id,
      tenant_id: DEMO.tenantId,
      broker_id: DEMO.brokerId,
      code: `LA-${String(i + 1).padStart(3, '0')}`,
      slug: p.slug,
      title: p.title,
      type: p.type,
      purpose: p.purpose,
      status,
      price: p.price,
      condo_fee: null,
      iptu: null,
      description: p.description,
      zip_code: null,
      street: null,
      street_number: null,
      complement: null,
      neighborhood: p.location.neighborhood,
      city: p.location.city,
      state: p.location.state,
      hide_exact_address: true,
      bedrooms: p.bedrooms,
      suites: p.suites,
      bathrooms: p.bathrooms,
      parking: p.parking,
      built_area: p.area,
      total_area: null,
      floor: null,
      furnished: false,
      amenities: p.amenities,
      characteristics: {},
      featured: p.featured,
      documentation_verified: p.documentationVerified,
      cover_image_url: p.image.src,
      model3d: p.has3DModel
        ? { enabled: true, url: p.model3DUrl, poster: p.model3DPoster, config: p.model3DConfig }
        : null,
      virtual_tour: tour,
      reserved: i === 3,
      appraisal_value: null,
      published_at: status === 'published' ? iso((30 - i * 3) * DAY) : null,
      created_at: iso((40 - i * 3) * DAY),
      updated_at: iso((i + 1) * DAY),
      broker_name: DEMO.name,
      broker_creci: 'CRECI 00000-F (demonstração)',
      broker_whatsapp: null,
      broker_photo_url: '/demo/corretor-demo-foto.webp',
    })
    p.gallery.forEach((g, j) =>
      media.push({
        id: `${id.slice(0, -2)}m${j}`,
        tenant_id: DEMO.tenantId,
        property_id: id,
        kind: 'photo',
        url: g.src,
        storage_path: null,
        alt: g.alt,
        position: j,
        is_cover: j === 0,
        metadata: { fallback: g.fallback },
        created_at: iso(30 * DAY),
      }),
    )
  })
  return { rows, media }
}

function buildLeads(propertyIds: string[]): { leads: Row[]; notes: Row[] } {
  const people: [string, string, number, number | null, string, string][] = [
    // nome, etapa, horas atrás, imóvel, canal, origem
    ['Carla Mendes', 'new', 2, 0, 'form', 'instagram'],
    ['Rafael Lima', 'new', 9, 2, 'visit_request', 'google'],
    ['Beatriz Nogueira', 'new', 20, null, 'form', 'whatsapp_status'],
    ['Juliana Costa', 'contacted', 30, 1, 'info_request', 'instagram'],
    ['Thiago Freitas', 'contacted', 52, 4, 'form', 'portal'],
    ['Marcos Silva', 'qualified', 70, 0, 'form', 'google'],
    ['Helena Duarte', 'qualified', 96, 5, 'info_request', 'indicacao'],
    ['Patrícia Rocha', 'visit_scheduled', 120, 2, 'visit_request', 'placa'],
    ['André Batista', 'visit_scheduled', 150, 1, 'visit_request', 'instagram'],
    ['Bruno Alves', 'negotiation', 200, 4, 'form', 'google'],
    ['Fernanda Dias', 'proposal', 260, 0, 'form', 'indicacao'],
    ['Lucas Martins', 'converted', 400, 6, 'visit_request', 'placa'],
    ['Renata Moura', 'converted', 600, 3, 'form', 'instagram'],
    ['Sônia Ramos', 'lost', 500, 1, 'info_request', 'portal'],
  ]
  const leads = people.map(([name, status, hours, prop, channel, source], i) => ({
    id: `00000000-0000-4000-8000-0000000d02${String(i + 10)}`,
    tenant_id: DEMO.tenantId,
    property_id: prop === null ? null : propertyIds[prop],
    broker_id: DEMO.brokerId,
    name,
    // Números claramente fictícios (9 0000-00xx), para o WhatsApp da demonstração não abrir conversa com alguém real.
    phone: `849000000${String(i + 10).slice(-2)}`,
    email: null,
    message: prop === null ? 'Procuro apartamento de 2 quartos perto da praia, até R$ 450 mil.' : 'Tenho interesse neste imóvel. Ainda está disponível?',
    channel,
    status,
    source,
    page_path: null,
    referrer: null,
    utm_source: source === 'instagram' ? 'instagram' : source === 'google' ? 'google' : null,
    utm_medium: source === 'instagram' ? 'social' : source === 'google' ? 'cpc' : null,
    utm_campaign: source === 'instagram' ? 'lancamentos-novembro' : null,
    created_at: iso(hours * 3_600_000),
    updated_at: iso(Math.max(1, hours - 6) * 3_600_000),
  }))
  const notes = [
    ['Marcos Silva', 'Quer 3 quartos, aprovado no financiamento até R$ 900 mil. Prefere condomínio.'],
    ['Patrícia Rocha', 'Visita marcada para sábado às 10h. Vai levar o marido.'],
    ['Fernanda Dias', 'Proposta de R$ 860 mil à vista. Aguardando retorno do proprietário.'],
  ].map(([name, body], i) => ({
    id: `00000000-0000-4000-8000-0000000d03${String(i + 10)}`,
    tenant_id: DEMO.tenantId,
    lead_id: leads.find((l) => l.name === name)?.id,
    author_id: DEMO.userId,
    body,
    created_at: iso((i + 1) * 20 * 3_600_000),
  }))
  return { leads, notes }
}

/** Lembretes com data (agenda): alguns hoje, um atrasado e visitas nos próximos dias. */
function buildTasks(leads: { id: string; name: string; property_id: string | null }[]) {
  const at = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()
  const plan: [string, string, string, number][] = [
    ['Patrícia Rocha', 'visit', 'Visita com Patrícia Rocha', 20],
    ['André Batista', 'visit', 'Visita com André Batista', 46],
    ['Fernanda Dias', 'follow_up', 'Retorno do proprietário sobre a proposta', 4],
    ['Juliana Costa', 'call', 'Ligar para a Juliana Costa', -3],
  ]
  return plan.map(([name, kind, title, hours], i) => {
    const lead = leads.find((l) => l.name === name)
    return {
      id: `00000000-0000-4000-8000-0000000d04${String(i + 10)}`,
      tenant_id: DEMO.tenantId,
      lead_id: lead?.id ?? null,
      property_id: lead?.property_id ?? null,
      broker_id: DEMO.brokerId,
      kind,
      title,
      notes: null,
      due_at: at(hours),
      done_at: null,
      created_at: at(-30),
      updated_at: at(-30),
    }
  })
}

export function buildTables(): Tables {
  const { rows, media } = buildProperties()
  const { leads, notes } = buildLeads(rows.map((r) => r.id as string))
  return {
    properties: rows,
    property_media: media,
    leads,
    lead_notes: notes,
    crm_tasks: buildTasks(leads as { id: string; name: string; property_id: string | null }[]),
    proposals: [],
    clients: [],
    client_documents: [],
    client_events: [],
    profiles: [{ id: DEMO.userId, full_name: DEMO.name, is_platform_admin: false }],
    tenants: [{ id: DEMO.tenantId, name: `${DEMO.name} (demonstração)`, slug: DEMO.accountSlug, status: 'active', kind: 'solo', plan_code: 'corretor_premium' }],
    tenant_members: [
      { tenant_id: DEMO.tenantId, user_id: DEMO.userId, role: 'owner', tenants: { name: DEMO.name, slug: DEMO.accountSlug } },
    ],
    tenant_settings: [
      {
        tenant_id: DEMO.tenantId,
        display_name: DEMO.name,
        legal_name: null,
        tagline: 'Me chama e eu te ajudo a encontrar o imóvel ideal!',
        creci: 'CRECI 00000-F (demonstração)',
        phone: null,
        whatsapp: null,
        whatsapp_message: null,
        email: null,
        address_line: null,
        city: 'Natal',
        state: 'RN',
        logo_url: null,
        favicon_url: null,
        primary_color: '#0b2340',
        secondary_color: '#d9b47a',
        instagram_url: null,
        facebook_url: null,
        business_hours: 'Seg. a sáb., 8h às 19h',
      },
    ],
    brokers: [
      {
        id: DEMO.brokerId,
        tenant_id: DEMO.tenantId,
        user_id: DEMO.userId,
        active: true,
        is_demo: true,
        name: DEMO.name,
        professional_title: 'Corretor de imóveis',
        tagline: 'Me chama e eu te ajudo a encontrar o imóvel ideal!',
        headline: 'Especialista em imóveis residenciais e condomínios em Natal/RN',
        bio: 'Ajudo famílias e investidores a encontrarem imóveis que realmente façam sentido para seus objetivos. Acompanho cada etapa, da primeira visita à entrega das chaves, com atenção especial à documentação.',
        creci: 'CRECI 00000-F (demonstração)',
        city: 'Natal',
        state: 'RN',
        years_experience: 8,
        specialties: ['Casas em condomínio', 'Apartamentos', 'Primeiro imóvel', 'Investimento'],
        regions: ['Ponta Negra', 'Capim Macio', 'Nova Parnamirim', 'Tirol', 'Lagoa Nova'],
        languages: ['Português', 'Espanhol'],
        highlights: ['Acompanho a documentação até a chave', 'Visitas presenciais e por vídeo', 'Atendimento também aos sábados'],
        whatsapp: null,
        phone: null,
        email: null,
        instagram_url: null,
        photo_url: '/demo/corretor-demo-foto.webp',
        cover_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=70',
        logo_url: null,
        accent_color: 'navy',
        profile_slug: DEMO.slug,
        public_profile: true,
        social_links: {},
        seo_description: 'Lucas Andrade, corretor de imóveis em Natal/RN: casas em condomínio, apartamentos e primeiro imóvel.',
      },
    ],
    broker_testimonials: [
      ['Cliente de demonstração · Ana P.', 5, 'Depoimento de demonstração: o Lucas entendeu exatamente o que a nossa família precisava e encontrou a casa em poucas semanas.'],
      ['Cliente de demonstração · Ricardo M.', 5, 'Depoimento de demonstração: atendimento atencioso, visitas bem organizadas e toda a documentação acompanhada de perto.'],
    ].map(([author_name, rating, comment], i) => ({
      id: `00000000-0000-4000-8000-0000000d04${String(i + 10)}`,
      author_name,
      rating,
      comment,
      source: 'demo',
      author_photo_url: null,
      testimonial_date: iso((60 + i * 40) * DAY).slice(0, 10),
    })),
    plans: [
      { code: 'presenca_pro', name: 'Presença Pro', limits: { max_properties: 50, max_users: 1, max_brokers: 1 }, active: true, position: 10 },
      { code: 'corretor_premium', name: 'Premium Corretor', limits: { max_properties: 150, max_users: 2, max_brokers: 1 }, active: true, position: 11 },
    ],
  }
}

/** Indicadores fictícios coerentes com os imóveis e contatos da demonstração. */
export function demoMetrics(tables: Tables, days: number): Row {
  const rnd = seeded(days * 97)
  const end = new Date()
  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(end.getTime() - (days - 1 - i) * DAY)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    const trend = 0.75 + (0.5 * i) / Math.max(1, days - 1)
    const visitors = Math.round((weekend ? 26 : 18) * trend + rnd() * 10)
    const contacts = Math.round(visitors * (0.06 + rnd() * 0.05))
    return { day: d.toISOString().slice(0, 10), visitors, contacts, leads: Math.round(contacts * 0.45) }
  })
  const sum = (k: 'visitors' | 'contacts' | 'leads') => daily.reduce((a, d) => a + d[k], 0)
  const visitors = sum('visitors')
  const leads = sum('leads')
  const contacts = sum('contacts')
  const totals = {
    visitors,
    page_views: Math.round(visitors * 3.4),
    property_views: Math.round(visitors * 2.1),
    property_viewers: Math.round(visitors * 0.72),
    model3d_opens: Math.round(visitors * 0.09),
    model3d_interactions: Math.round(visitors * 0.31),
    tour_opens: Math.round(visitors * 0.14),
    immersive_sessions: Math.round(visitors * 0.18),
    whatsapp_clicks: Math.round(contacts * 0.7),
    visit_requests: Math.round(contacts * 0.3),
    intent_sessions: contacts,
    searches: Math.round(visitors * 0.8),
    leads,
  }
  const previous = Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, Math.round(v * (0.72 + rnd() * 0.12))]))
  const weights = [0.24, 0.19, 0.16, 0.13, 0.11, 0.09, 0.05, 0.03]
  // Cada imóvel converte de um jeito (uns atraem cliques, outros só visitas).
  const conversion = [1.5, 0.45, 1.1, 0.3, 0.9, 0.2, 0.6, 0.15]
  const props = tables.properties.map((p, i) => {
    const w = weights[i] ?? 0.02
    const c = (conversion[i] ?? 0.3) * w
    const views = Math.round(totals.property_views * w)
    return {
      id: p.id,
      title: p.title,
      code: p.code,
      slug: p.slug,
      status: p.status,
      has3d: Boolean(p.model3d),
      has_tour: Boolean(p.virtual_tour),
      views,
      viewers: Math.round(views * 0.7),
      model3d_opens: p.model3d ? Math.round(views * 0.3) : 0,
      tour_opens: p.virtual_tour ? Math.round(views * 0.22) : 0,
      immersive_sessions: p.model3d || p.virtual_tour ? Math.round(views * 0.25) : 0,
      whatsapp_clicks: Math.round(totals.whatsapp_clicks * c * 0.6),
      visit_requests: Math.round(totals.visit_requests * c * 0.6),
      intent_sessions: Math.round(contacts * c * 0.6),
      leads: Math.round(leads * c * 0.6),
    }
  })
  const sources = [
    ['instagram', 0.38],
    ['google', 0.24],
    ['whatsapp', 0.16],
    ['direto', 0.12],
    ['Placa (QR Code)', 0.06],
    ['Portais', 0.04],
  ].map(([source, share]) => ({ source, visitors: Math.round(visitors * (share as number)) }))
  return {
    period: { days, from: daily[0].day, to: daily[daily.length - 1].day },
    totals,
    previous,
    daily,
    properties: props,
    sources,
  }
}
