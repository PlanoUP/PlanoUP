import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { goToSection } from './sectionNav'

/** Rola até a âncora da URL (`/corretores#planos`) depois que a página monta; sem âncora, vai ao topo. */
export function useHashScroll() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const t = window.setTimeout(() => goToSection(decodeURIComponent(hash.slice(1))), 80)
    return () => window.clearTimeout(t)
  }, [hash])
}
