import { describe, expect, it } from 'vitest'
import { IMPULSIGO_FAVICON, holdPlatformFavicon, isImpulsigoHost, platformFaviconActive } from '@/tenant/platformBrand'
import { applyTenantTheme } from '@/tenant/theme'
import { defaultTenant } from '@/tenant/defaultTenant'

describe('marca da plataforma por endereço', () => {
  it('reconhece só o endereço da Impulsigo', () => {
    expect(isImpulsigoHost('impulsigo.vercel.app')).toBe(true)
    expect(isImpulsigoHost('impulsigo.com.br')).toBe(true)
    expect(isImpulsigoHost('www.impulsigo.com.br')).toBe(true)
    expect(isImpulsigoHost('legalize-one.vercel.app')).toBe(false)
    expect(isImpulsigoHost('localhost')).toBe(false)
  })
})

/** Documento mínimo: só o <link rel="icon"> e o estilo da raiz que o tema mexe. */
function fakeDoc(href = '/favicon.svg') {
  const attrs = new Map<string, string>([
    ['href', href],
    ['type', 'image/svg+xml'],
  ])
  const icon = {
    getAttribute: (k: string) => attrs.get(k) ?? null,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    removeAttribute: (k: string) => void attrs.delete(k),
  }
  const doc = {
    documentElement: { style: { setProperty() {}, removeProperty() {} } },
    querySelector: (sel: string) => (sel.includes('icon') ? icon : null),
  } as unknown as Document
  return { doc, href: () => attrs.get('href') }
}

const withFavicon = (url: string) => ({ ...defaultTenant, branding: { ...defaultTenant.branding, faviconUrl: url } })

describe('ícone da aba acompanha a logo Impulsigo', () => {
  it('troca enquanto a tela está aberta e devolve o anterior ao sair', () => {
    const { doc, href } = fakeDoc()
    const release = holdPlatformFavicon(doc)
    expect(href()).toBe(IMPULSIGO_FAVICON)
    expect(platformFaviconActive()).toBe(true)

    // O tema da imobiliária carregado depois não traz o ícone antigo de volta.
    applyTenantTheme(withFavicon('/corretor.png'), doc)
    expect(href()).toBe(IMPULSIGO_FAVICON)

    release()
    release() // repetir não desconta duas vezes
    expect(platformFaviconActive()).toBe(false)
    expect(href()).toBe('/favicon.svg')
  })

  it('fora das telas da Impulsigo, o ícone próprio da imobiliária continua valendo', () => {
    const { doc, href } = fakeDoc()
    applyTenantTheme(withFavicon('/corretor.png'), doc)
    expect(href()).toBe('/corretor.png')
  })

  it('sem ícone próprio e fora do endereço da Impulsigo, mantém o padrão', () => {
    const { doc, href } = fakeDoc()
    applyTenantTheme(defaultTenant, doc)
    expect(href()).toBe('/favicon.svg')
  })
})
