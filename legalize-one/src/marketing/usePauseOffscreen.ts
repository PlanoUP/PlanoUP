import { useEffect } from 'react'

const ANIMATED = '.ipg-float, .ipg-pulse, .ipg-beam'

/**
 * Animações contínuas (flutuação, pulso, feixe de luz) param quando saem da tela e voltam quando
 * reaparecem: menos processador e bateria, sem mudar nada no que a pessoa vê.
 */
export function usePauseOffscreen(): void {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle('ipg-paused', !e.isIntersecting)
      },
      { rootMargin: '100px 0px' },
    )
    const seen = new WeakSet<Element>()
    const scan = () => {
      document.querySelectorAll(ANIMATED).forEach((el) => {
        if (seen.has(el)) return
        seen.add(el)
        io.observe(el)
      })
    }
    scan()
    let queued = 0
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(queued)
      queued = requestAnimationFrame(scan)
    })
    mo.observe(document.getElementById('conteudo') ?? document.body, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(queued)
      io.disconnect()
      mo.disconnect()
    }
  }, [])
}
