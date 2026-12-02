/**
 * PLANOS E ENTITLEMENTS — fonte única para a interface.
 * Espelha a tabela `plans` (supabase/seed.sql); os limites críticos são aplicados
 * pelo banco (trigger `enforce_property_plan`). Valores PROVISÓRIOS, sem cobrança.
 * Use `hasFeature` / `limitOf` / `canAdd` — nunca compare o código do plano no meio da UI.
 */
export type PlanCode =
  | 'start'
  | 'pro'
  | 'premium'
  | 'corretor'
  | 'presenca_pro'
  | 'corretor_premium'
  | 'corretor_360'
  | 'crm_essencial'
  | 'crm_connect'
  | 'crm_intelligence'

export type Feature =
  | 'model3d'
  | 'virtual_tour'
  | 'analytics_advanced'
  | 'reports'
  | 'premium_listings'
  | 'custom_domain'
  | 'qr_codes'
  | 'property_videos'
  | 'business_card'
  /** Funil, agenda, propostas e painel comercial (migration 0018). */
  | 'crm'
  /** Site/perfil público e imóveis publicados. CRM avulso não tem. */
  | 'public_site'
  /** WhatsApp oficial integrado (CRM Connect; ainda não operacional). */
  | 'whatsapp_api'
  /** Agentes de IA (CRM Intelligence; ainda não operacional). */
  | 'ai_agents'

export type LimitKey =
  | 'max_properties'
  | 'max_users'
  | 'max_brokers'
  | 'max_photos_per_property'
  | 'max_videos_per_property'
  | 'ai_conversations_per_month'

export interface Entitlements {
  plan: PlanCode
  /** `null` = ilimitado. */
  limits: Record<LimitKey, number | null>
  features: Record<Feature, boolean> & { support: 'email' | 'whatsapp' | 'priority' }
}

function crmPlan(
  plan: PlanCode,
  name: string,
  monthly: number,
  extra: { whatsapp_api: boolean; ai_agents: boolean },
  aiConversations: number,
): Entitlements & { name: string; price: Price } {
  return {
    plan,
    name,
    price: { setup: 0, monthly },
    limits: {
      max_properties: 100,
      max_users: 1,
      max_brokers: 1,
      max_photos_per_property: 10,
      max_videos_per_property: 0,
      ai_conversations_per_month: aiConversations,
    },
    features: {
      model3d: false,
      virtual_tour: false,
      analytics_advanced: true,
      reports: false,
      premium_listings: false,
      custom_domain: false,
      qr_codes: false,
      property_videos: false,
      business_card: false,
      crm: true,
      public_site: false,
      ...extra,
      support: 'whatsapp',
    },
  }
}

/** Preço de tabela (mesmo valor da migration; conferido pelo teste `plans.test.ts`). */
export interface Price {
  setup: number
  monthly: number
}

export const PLANS: Record<PlanCode, Entitlements & { name: string; price?: Price }> = {
  start: {
    plan: 'start',
    name: 'Start',
    limits: { max_properties: 30, max_users: 2, max_brokers: 3 , max_photos_per_property: null, max_videos_per_property: 0, ai_conversations_per_month: 0},
    features: {
      model3d: false,
      virtual_tour: true,
      analytics_advanced: false,
      reports: false,
      premium_listings: false,
      custom_domain: false,
      qr_codes: false,
      property_videos: false,
      business_card: false,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'email',
    },
  },
  pro: {
    plan: 'pro',
    name: 'Pro',
    limits: { max_properties: 150, max_users: 5, max_brokers: 15 , max_photos_per_property: null, max_videos_per_property: 0, ai_conversations_per_month: 0},
    features: {
      model3d: true,
      virtual_tour: true,
      analytics_advanced: true,
      reports: true,
      premium_listings: false,
      custom_domain: true,
      qr_codes: false,
      property_videos: false,
      business_card: false,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'whatsapp',
    },
  },
  premium: {
    plan: 'premium',
    name: 'Premium',
    limits: { max_properties: null, max_users: 15, max_brokers: null , max_photos_per_property: null, max_videos_per_property: 0, ai_conversations_per_month: 0},
    features: {
      model3d: true,
      virtual_tour: true,
      analytics_advanced: true,
      reports: true,
      premium_listings: true,
      custom_domain: true,
      qr_codes: false,
      property_videos: false,
      business_card: false,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'priority',
    },
  },
  // Corretor autônomo (migrations 0009 e 0014). Valores de teste, ajustáveis; sem cobrança.
  corretor: {
    plan: 'corretor',
    name: 'Corretor',
    limits: { max_properties: 30, max_users: 1, max_brokers: 1 , max_photos_per_property: null, max_videos_per_property: 0, ai_conversations_per_month: 0},
    features: {
      model3d: false,
      virtual_tour: true,
      analytics_advanced: false,
      reports: false,
      premium_listings: false,
      custom_domain: false,
      qr_codes: false,
      property_videos: false,
      business_card: false,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'whatsapp',
    },
  },
  // Impulsigo Corretor — Tabela Comercial 2026 (migration 0017; códigos antigos mantidos). O teste
  // `plans.test.ts` confere que estes valores são os mesmos da migration e da página de planos.
  presenca_pro: {
    plan: 'presenca_pro',
    name: 'Impulsigo Start',
    price: { setup: 597, monthly: 59.9 },
    limits: { max_properties: 50, max_users: 1, max_brokers: 1, max_photos_per_property: 20, max_videos_per_property: 0, ai_conversations_per_month: 0 },
    features: {
      model3d: false,
      virtual_tour: false,
      analytics_advanced: false,
      reports: false,
      premium_listings: false,
      custom_domain: false,
      qr_codes: false,
      property_videos: false,
      business_card: true,
      crm: false,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'whatsapp',
    },
  },
  corretor_premium: {
    plan: 'corretor_premium',
    name: 'Impulsigo Pro',
    price: { setup: 1197, monthly: 119.9 },
    limits: { max_properties: 150, max_users: 2, max_brokers: 1, max_photos_per_property: 30, max_videos_per_property: 3, ai_conversations_per_month: 0 },
    features: {
      model3d: true,
      virtual_tour: true,
      analytics_advanced: true,
      reports: true,
      premium_listings: true,
      custom_domain: true,
      qr_codes: true,
      property_videos: true,
      business_card: true,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'priority',
    },
  },
  // Mesmos limites e recursos do Pro; o que muda são os serviços de marketing da equipe.
  corretor_360: {
    plan: 'corretor_360',
    name: 'Impulsigo 360°',
    price: { setup: 1797, monthly: 1197 },
    limits: { max_properties: 150, max_users: 2, max_brokers: 1, max_photos_per_property: 30, max_videos_per_property: 3, ai_conversations_per_month: 0 },
    features: {
      model3d: true,
      virtual_tour: true,
      analytics_advanced: true,
      reports: true,
      premium_listings: true,
      custom_domain: true,
      qr_codes: true,
      property_videos: true,
      business_card: true,
      crm: true,
      public_site: true,
      whatsapp_api: false,
      ai_agents: false,
      support: 'priority',
    },
  },
  // CRM avulso (migration 0018). Essencial à venda; Connect e Intelligence são propostas (fora da venda).
  crm_essencial: crmPlan('crm_essencial', 'CRM Essencial', 49.9, { whatsapp_api: false, ai_agents: false }, 0),
  crm_connect: crmPlan('crm_connect', 'CRM Connect', 99.9, { whatsapp_api: true, ai_agents: false }, 0),
  crm_intelligence: crmPlan('crm_intelligence', 'CRM Intelligence', 199.9, { whatsapp_api: true, ai_agents: true }, 300),
}

/** Normaliza o JSON de `tenant_entitlements()` (desconhecido → plano Start, o mais restrito). */
export function parseEntitlements(raw: unknown): Entitlements {
  const value = (raw ?? {}) as { plan?: string; limits?: Record<string, unknown>; features?: Record<string, unknown> }
  const base = PLANS[(value.plan as PlanCode) in PLANS ? (value.plan as PlanCode) : 'start']
  const limits = { ...base.limits }
  for (const key of Object.keys(limits) as LimitKey[]) {
    const v = value.limits?.[key]
    if (v === null) limits[key] = null
    else if (typeof v === 'number') limits[key] = v
  }
  const features = { ...base.features }
  for (const key of Object.keys(features) as (keyof typeof features)[]) {
    const v = value.features?.[key]
    if (typeof v === typeof features[key]) (features as Record<string, unknown>)[key] = v
  }
  return { plan: base.plan, limits, features }
}

export function hasFeature(ent: Entitlements, feature: Feature): boolean {
  return ent.features[feature]
}

export function limitOf(ent: Entitlements, key: LimitKey): number | null {
  return ent.limits[key]
}

/** Ainda cabe mais um item? (ex.: canAdd(ent, 'max_properties', imoveisAtivos)) */
export function canAdd(ent: Entitlements, key: LimitKey, current: number): boolean {
  const limit = ent.limits[key]
  return limit === null || current < limit
}
