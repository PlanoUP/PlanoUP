import { describe, expect, it } from 'vitest'
import { isImpulsigoHost } from '@/tenant/platformBrand'

describe('marca da plataforma por endereço', () => {
  it('reconhece só o endereço da Impulsigo', () => {
    expect(isImpulsigoHost('impulsigo.vercel.app')).toBe(true)
    expect(isImpulsigoHost('legalize-one.vercel.app')).toBe(false)
    expect(isImpulsigoHost('localhost')).toBe(false)
  })
})
