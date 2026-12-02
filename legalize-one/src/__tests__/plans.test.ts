import { describe, expect, it } from 'vitest'
import { canAdd, parseEntitlements, PLANS } from '@/lib/entitlements'
import { PLANS as OFFER } from '@/marketing/offer'
import migration from '../../supabase/migrations/0017_tabela_comercial_2026.sql?raw'

/**
 * Fonte única dos planos do corretor: a migration 0017 (banco), `lib/entitlements` (painel) e
 * `marketing/offer` (página de planos) precisam dizer a mesma coisa.
 */
function planFromSql(code: string) {
  const start = migration.indexOf(`('${code}',`)
  expect(start).toBeGreaterThan(-1)
  const chunk = migration.slice(start, migration.indexOf('true)', start))
  const [, setup, monthly] = chunk.match(/'solo', \d+, ([\d.]+), ([\d.]+),/) ?? []
  const jsons = [...chunk.matchAll(/'(\{[\s\S]*?\})'/g)].map((m) => JSON.parse(m[1]))
  return { setup: Number(setup), monthly: Number(monthly), limits: jsons[0], features: jsons[1] }
}

describe('planos do corretor: banco, painel e página iguais', () => {
  for (const code of ['presenca_pro', 'corretor_premium', 'corretor_360'] as const) {
    it(`${code}: limites e recursos`, () => {
      const sql = planFromSql(code)
      expect(PLANS[code].limits).toEqual(sql.limits)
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

  it('limite de fotos lido do banco e checado no painel', () => {
    const ent = parseEntitlements({ plan: 'presenca_pro', limits: { max_photos_per_property: 20 } })
    expect(canAdd(ent, 'max_photos_per_property', 19)).toBe(true)
    expect(canAdd(ent, 'max_photos_per_property', 20)).toBe(false)
    // Planos das imobiliárias continuam sem limite de fotos.
    expect(parseEntitlements({ plan: 'premium' }).limits.max_photos_per_property).toBeNull()
  })

  it('página de planos: nomes e selo da tabela comercial', () => {
    expect(OFFER.map((p) => p.name)).toEqual(['Impulsigo Start', 'Impulsigo Pro', 'Impulsigo 360°'])
    expect(OFFER.find((p) => p.featured)?.badge).toBe('Mais escolhido')
  })
})
