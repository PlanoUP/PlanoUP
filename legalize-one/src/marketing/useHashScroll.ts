import { useEffect } from 'react'
import { useLocation } from 'react-router'

/** Rola até a âncora da URL (`/corretores#criar`) depois que a página monta. */
export function useHashScroll() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const id = decodeURIComponent(hash.slice(1))
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    return () => window.clearTimeout(t)
  }, [hash])
}
