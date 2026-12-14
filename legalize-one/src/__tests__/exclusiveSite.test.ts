import { describe, expect, it } from 'vitest'
import { exclusiveSite } from '@/dashboard/publicLinks'

describe('site exclusivo do corretor (campo "Site" em Meu site)', () => {
  it('aceita endereço https e tira a barra final', () => {
    expect(exclusiveSite(' https://legalize-imoveis.vercel.app/ ')).toBe('https://legalize-imoveis.vercel.app')
    expect(exclusiveSite('https://www.legalize.com.br')).toBe('https://www.legalize.com.br')
  })
  it('ignora vazio, http sem segurança e valores que não são endereço', () => {
    expect(exclusiveSite('')).toBeNull()
    expect(exclusiveSite(null)).toBeNull()
    expect(exclusiveSite('http://legalize.com.br')).toBeNull()
    expect(exclusiveSite('javascript:alert(1)')).toBeNull()
    expect(exclusiveSite('meu site')).toBeNull()
  })
})
