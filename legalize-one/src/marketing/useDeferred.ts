import { startTransition, useEffect, useState } from 'react'
import { NEED_ALL_SECTIONS } from './sectionNav'

/**
 * Libera o resto da página (abaixo do topo) quando o navegador fica livre, em uma transição
 * interrompível: o celular pinta e responde ao toque antes de montar as seções pesadas.
 * Com âncora na URL (#criar, #planos…) tudo é montado na hora, para a rolagem achar o destino.
 */
export function useDeferredRest(): boolean {
  const [ready, setReady] = useState(() => typeof window !== 'undefined' && Boolean(window.location.hash))
  useEffect(() => {
    if (ready) return
    const go = () => startTransition(() => setReady(true))
    // Toque numa âncora antes de tudo montar: monta na hora.
    const now = () => setReady(true)
    window.addEventListener('hashchange', now)
    window.addEventListener('popstate', now)
    window.addEventListener(NEED_ALL_SECTIONS, now)
    const off = () => {
      window.removeEventListener('hashchange', now)
      window.removeEventListener('popstate', now)
      window.removeEventListener(NEED_ALL_SECTIONS, now)
    }
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(go, { timeout: 1200 })
      return () => {
        window.cancelIdleCallback(id)
        off()
      }
    }
    const t = setTimeout(go, 200)
    return () => {
      clearTimeout(t)
      off()
    }
  }, [ready])
  return ready
}
