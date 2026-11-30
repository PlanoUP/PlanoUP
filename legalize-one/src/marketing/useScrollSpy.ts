import { useEffect, useState } from 'react'

/**
 * Seção visível no momento (a que cruza a faixa central da tela). Observa também as seções que
 * montam depois (o resto da página entra quando o navegador fica livre).
 */
export function useScrollSpy(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join(',')
  useEffect(() => {
    const list = key ? key.split(',') : []
    if (!list.length) return
    const seen = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    const scan = () => {
      for (const id of list) {
        const el = document.getElementById(id)
        if (el && !seen.has(el)) {
          seen.add(el)
          io.observe(el)
        }
      }
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.getElementById('conteudo') ?? document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [key])
  return active
}
