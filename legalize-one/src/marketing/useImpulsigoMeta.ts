import { useEffect } from 'react'

const ORIGIN = 'https://impulsigo.vercel.app'

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

/**
 * Título, descrição, canonical e Open Graph das páginas da Impulsigo (sem o sufixo da imobiliária).
 * O HTML de entrada (impulsigo.html) já traz as tags para quem não executa JavaScript.
 */
export function useImpulsigoMeta({ title, description, path }: { title: string; description: string; path: string }) {
  useEffect(() => {
    const prev = { title: document.title, theme: document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content }
    document.title = title
    setMeta('name', 'description', description)
    setMeta('name', 'theme-color', '#050a18')
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', ORIGIN + path)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:site_name', 'Impulsigo')
    setMeta('property', 'og:image', `${ORIGIN}/impulsigo/og.jpg`)
    setMeta('name', 'twitter:card', 'summary_large_image')
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = ORIGIN + path
    return () => {
      document.title = prev.title
      if (prev.theme) setMeta('name', 'theme-color', prev.theme)
      canonical?.remove()
    }
  }, [title, description, path])
}
