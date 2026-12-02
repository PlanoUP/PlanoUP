/**
 * PLANOS E ENTITLEMENTS — fonte única para a interface.
 * Espelha a tabela `plans` (supabase/seed.sql); os limites críticos são aplicados
 * pelo banco (trigger `enforce_property_plan`). Valores PROVISÓRIOS, sem cobrança.
 * Use `hasFeature` / `limitOf` / `canAdd` — nunca compare o código do plano no meio da UI.
 */
export type PlanCode = 'start' | 'pro' | 'premium' | 'corretor' | 'presenca_pro' | 'corretor_premium' | 'corretor_360'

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

export type LimitKey = 'max_properties' | 'max_users' | 'max_brokers' | 'max_photos_per_property' | 'max_videos_per_property'

export interface Entitlements {
  plan: PlanCode
  /** `null` = ilimitado. */
  limits: Record<LimitKey, number | null>
  features: Record<Feature, boolean> & { support: 'email' | 'whatsapp' | 'priority' }
}

export const PLANS: Record<PlanCode, Entitlements & { name: string }> = {
  start: {
    plan: 'start',
    name: 'Start',
    limits: { max_properties: 30, max_users: 2, max_brokers: 3 , max_photos_per_property: null, max_videos_per_property: 0},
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
      support: 'email',
    },
  },
  pro: {
    plan: 'pro',
    name: 'Pro',
    limits: { max_properties: 150, max_users: 5, max_brokers: 15 , max_photos_per_property: null, max_videos_per_property: 0},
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
      support: 'whatsapp',
    },
  },
  premium: {
    plan: 'premium',
    name: 'Premium',
    limits: { max_properties: null, max_users: 15, max_brokers: null , max_photos_per_property: null, max_videos_per_property: 0},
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
      support: 'priority',
    },
  },
  // Corretor autônomo (migrations 0009 e 0014). Valores de teste, ajustáveis; sem cobrança.
  corretor: {
    plan: 'corretor',
    name: 'Corretor',
    limits: { max_properties: 30, max_users: 1, max_brokers: 1 , max_photos_per_property: null, max_videos_per_property: 0},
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
      support: 'whatsapp',
    },
  },
  // Impulsigo Corretor — Tabela Comercial 2026 (migration 0017; códigos antigos mantidos). O teste
  // `plans.test.ts` confere que estes valores são os mesmos da migration e da página de planos.
  presenca_pro: {
    plan: 'presenca_pro',
    name: 'Impulsigo Start',
    limits: { max_properties: 50, max_users: 1, max_brokers: 1, max_photos_per_property: 20, max_videos_per_property: 0 },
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
      support: 'whatsapp',
    },
  },
  corretor_premium: {
    plan: 'corretor_premium',
    name: 'Impulsigo Pro',
    limits: { max_properties: 150, max_users: 2, max_brokers: 1, max_photos_per_property: 30, max_videos_per_property: 3 },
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
      support: 'priority',
    },
  },
  // Mesmos limites e recursos do Pro; o que muda são os serviços de marketing da equipe.
  corretor_360: {
    plan: 'corretor_360',
    name: 'Impulsigo 360°',
    limits: { max_properties: 150, max_users: 2, max_brokers: 1, max_photos_per_property: 30, max_videos_per_property: 3 },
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
      support: 'priority',
    },
  },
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
