import { useEffect } from 'react'

/** Endereço próprio da Impulsigo: login e painel usam a marca da plataforma, não a da imobiliária padrão. */
export const IMPULSIGO_HOST = 'impulsigo.vercel.app'

/** Todos os endereços da Impulsigo: o atual e o domínio próprio (impulsigo.com.br), já reconhecido antes de ir ao ar. */
export const IMPULSIGO_HOSTS: ReadonlyArray<string> = [IMPULSIGO_HOST, 'impulsigo.com.br', 'www.impulsigo.com.br']

/** Ícone da aba igual ao símbolo do ImpulsigoLogo (quadrado azul com as setas). */
export const IMPULSIGO_FAVICON = '/impulsigo/favicon.svg'

export function isImpulsigoHost(hostname: string = typeof window !== 'undefined' ? window.location.hostname : ''): boolean {
  return IMPULSIGO_HOSTS.includes(hostname.toLowerCase())
}

/** Troca o ícone da aba. */
export function setFavicon(href: string, type: string | null, doc: Document = document): void {
  const icon = doc.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!icon) return
  icon.setAttribute('href', href)
  if (type) icon.setAttribute('type', type)
  else icon.removeAttribute('type')
}

let platformFaviconHolds = 0

/** Alguma tela com a marca Impulsigo está aberta: o ícone da aba deve ser o da Impulsigo. */
export function platformFaviconActive(): boolean {
  return platformFaviconHolds > 0
}

/** Põe o ícone da Impulsigo na aba; a função devolvida desfaz (volta o anterior quando ninguém mais segura). */
export function holdPlatformFavicon(doc: Document = document): () => void {
  const icon = doc.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!icon) return () => {}
  const prevHref = icon.getAttribute('href')
  const prevType = icon.getAttribute('type')
  platformFaviconHolds += 1
  setFavicon(IMPULSIGO_FAVICON, 'image/svg+xml', doc)
  let released = false
  return () => {
    if (released) return
    released = true
    platformFaviconHolds -= 1
    if (platformFaviconHolds === 0 && !isImpulsigoHost() && prevHref) setFavicon(prevHref, prevType, doc)
  }
}

/**
 * Enquanto a tela estiver aberta (e `active` for verdadeiro), a aba mostra o ícone da Impulsigo,
 * para combinar com o ImpulsigoLogo do cabeçalho. Ao sair, volta o ícone anterior.
 */
export function usePlatformFavicon(active = true): void {
  useEffect(() => (active ? holdPlatformFavicon() : undefined), [active])
}
