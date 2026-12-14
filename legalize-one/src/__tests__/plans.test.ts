import { describe, expect, it } from 'vitest'
import { canAdd, parseEntitlements, PLANS } from '@/lib/entitlements'
import { COMPARISON, CRM_PLANS, FOUNDERS_OFFER, PLANS as OFFER } from '@/marketing/offer'
import migration from '../../supabase/migrations/0017_tabela_comercial_2026.sql?raw'
import migration18 from '../../supabase/migrations/0018_crm_saas.sql?raw'

/**
 * Fonte única dos planos do corretor: a migration 0017 (banco), `lib/entitlements` (painel) e
 * `marketing/offer` (página de planos) precisam dizer a mesma coisa.
 */
function planFromSql(code: string, source = migration) {
  const start = source.indexOf(`('${code}',`)
  expect(start).toBeGreaterThan(-1)
  const end = source.slice(start).search(/(true|false)\)/)
  const chunk = source.slice(start, start + end)
  const [, setup, monthly] = chunk.match(/'solo', \d+, ([\d.]+), ([\d.]+),/) ?? []
  const jsons = [...chunk.matchAll(/'(\{[\s\S]*?\})'/g)].map((m) => JSON.parse(m[1]))
  return { setup: Number(setup), monthly: Number(monthly), limits: jsons[0], features: jsons[1] }
}

describe('planos do corretor: banco, painel e página iguais', () => {
  for (const code of ['presenca_pro', 'corretor_premium', 'corretor_360'] as const) {
    it(`${code}: limites e recursos`, () => {
      const sql = planFromSql(code)
      expect(PLANS[code].limits).toEqual({ ai_conversations_per_month: 0, ...sql.limits })
      expect(PLANS[code].features).toEqual(sql.features)
    })
    it(`${code}: preços e limites anunciados`, () => {
      const sql = planFromSql(code)
      const offer = OFFER.find((p) => p.id === code)!
      expect(offer.monthly).toBe(sql.monthly)
      expect(offer.setup).toBe(sql.setup)
      expect(offer.maxProperties).toBe(sql.limits.max_properties)
      expect(offer.maxPhotos).toBe(sql.limits.max_photos_per_property)
    })
  }

  it('valores comerciais definidos', () => {
    expect(OFFER.map((p) => [p.id, p.monthly, p.setup, p.maxProperties, p.maxPhotos])).toEqual([
      ['presenca_pro', 59.9, 597, 50, 20],
      ['corretor_premium', 119.9, 1197, 150, 30],
      ['corretor_360', 1197, 1797, 150, 30],
    ])
  })

  it('oferta Fundadores: Pro com implantação de R$ 597 e mensalidade normal, ainda desligada', () => {
    const pro = OFFER.find((p) => p.id === 'corretor_premium')!
    expect(FOUNDERS_OFFER).toMatchObject({ enabled: false, plan: 'corretor_premium', setup: 597, monthly: pro.monthly })
    expect(FOUNDERS_OFFER.setup).toBeLessThan(pro.setup)
  })

  it('limite de fotos lido do banco e checado no painel', () => {
    const ent = parseEntitlements({ plan: 'presenca_pro', limits: { max_photos_per_property: 20 } })
    expect(canAdd(ent, 'max_photos_per_property', 19)).toBe(true)
    expect(canAdd(ent, 'max_photos_per_property', 20)).toBe(false)
    // Planos das imobiliárias continuam sem limite de fotos.
    expect(parseEntitlements({ plan: 'premium' }).limits.max_photos_per_property).toBeNull()
  })

  it('página de planos: nomes, sem selo de popularidade nem suporte prioritário sem prazo definido', () => {
    expect(OFFER.map((p) => p.name)).toEqual(['Impulsigo Start', 'Impulsigo Pro', 'Impulsigo 360°'])
    // Sem clientes ainda: nada de "Mais escolhido". Sem SLA: nada de "suporte prioritário".
    expect(OFFER.some((p) => p.badge)).toBe(false)
    const texts = [...OFFER.flatMap((p) => p.items.map((i) => i.text)), ...COMPARISON.map((c) => c.label)].join(' ')
    expect(texts).not.toMatch(/prioritári/i)
  })

  for (const code of ['crm_essencial', 'crm_connect', 'crm_intelligence'] as const) {
    it(`${code}: banco, painel e página iguais`, () => {
      const sql = planFromSql(code, migration18)
      expect(PLANS[code].limits).toEqual(sql.limits)
      expect(PLANS[code].features).toEqual(sql.features)
      expect(PLANS[code].price).toEqual({ setup: sql.setup, monthly: sql.monthly })
      expect(CRM_PLANS.find((p) => p.id === code)?.monthly).toBe(sql.monthly)
    })
  }

  it('CRM avulso: só o Essencial à venda; sem site; Start sem CRM', () => {
    expect(CRM_PLANS.filter((p) => p.available).map((p) => p.id)).toEqual(['crm_essencial'])
    expect(migration18).toMatch(/\('crm_connect'[\s\S]*?false\)/)
    expect(PLANS.crm_essencial.features.public_site).toBe(false)
    expect(PLANS.presenca_pro.features.crm).toBe(false)
    // Planos das imobiliárias continuam com CRM e site (chave ausente no banco = liberado).
    const agency = parseEntitlements({ plan: 'premium', features: {} })
    expect(agency.features.crm).toBe(true)
    expect(agency.features.public_site).toBe(true)
    expect(agency.features.ai_agents).toBe(false)
  })
})
