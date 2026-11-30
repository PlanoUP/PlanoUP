/** Navegação por seções das páginas da Impulsigo (âncoras, menu do celular e scroll spy). */
export interface PageSection {
  id: string
  label: string
  /** Agrupamento no menu do celular. */
  group: 'Conhecer' | 'Experimentar' | 'Decidir'
  /** Fica só no menu do celular (o cabeçalho do computador mostra os itens principais). */
  menuOnly?: boolean
}

export const NEED_ALL_SECTIONS = 'ipg:need-all-sections'

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

let releaseHold: (() => void) | null = null

/**
 * Seções acima do destino ainda podem carregar e mudar de altura (conteúdo sob demanda). Por alguns
 * segundos, se a página crescer, realinha o destino sem animação — e solta assim que a pessoa rolar.
 */
function holdPosition(el: HTMLElement): void {
  releaseHold?.()
  const content = document.getElementById('conteudo') ?? document.body
  const misaligned = () => {
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    return Math.abs(el.getBoundingClientRect().top - margin) > 24
  }
  let settled = false
  const settle = window.setTimeout(() => (settled = true), 1400) // fim aproximado da rolagem suave
  const realign = () => {
    if (settled && misaligned()) el.scrollIntoView({ behavior: 'auto', block: 'start' })
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(realign) : null
  ro?.observe(content)
  const check = window.setTimeout(realign, 1500)
  const stop = window.setTimeout(() => releaseHold?.(), 5000)
  const userScroll = () => releaseHold?.()
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  events.forEach((e) => window.addEventListener(e, userScroll, { passive: true, once: true }))
  releaseHold = () => {
    ro?.disconnect()
    ;[settle, check, stop].forEach((t) => window.clearTimeout(t))
    events.forEach((e) => window.removeEventListener(e, userScroll))
    releaseHold = null
  }
}

/**
 * Vai até a seção: monta o resto da página se ainda não montou, rola (compensando o cabeçalho via
 * scroll-margin), grava a âncora na URL e leva o foco para o título da seção (teclado e leitores de tela).
 */
export function goToSection(id: string): void {
  window.dispatchEvent(new Event(NEED_ALL_SECTIONS))
  const started = performance.now()
  const attempt = () => {
    const el = document.getElementById(id)
    if (!el) {
      if (performance.now() - started < 6000) requestAnimationFrame(attempt)
      return
    }
    if (id === 'inicio') window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' })
    else {
      el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
      holdPosition(el)
    }
    if (window.location.hash !== `#${id}`) history.replaceState(history.state, '', `#${id}`)
    const target = el.querySelector<HTMLElement>('h1, h2') ?? el
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }
  attempt()
}
