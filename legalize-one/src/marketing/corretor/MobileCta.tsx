import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { cn } from '@/utils/cn'
import { goToSection } from '../sectionNav'

const jump = (id: string) => (e: MouseEvent) => {
  e.preventDefault()
  goToSection(id)
}

/**
 * Barra de conversão do celular: aparece depois do topo da página e some quando a pessoa está no
 * personalizador ou no formulário (que já têm os botões) e enquanto o teclado está aberto.
 */
export function MobileCta() {
  const [pastHero, setPastHero] = useState(false)
  const [covered, setCovered] = useState(false)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setPastHero(window.scrollY > window.innerHeight * 0.75))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    const visible = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target)
          else visible.delete(e.target)
        }
        setCovered(visible.size > 0)
      },
      { rootMargin: '-15% 0px -15% 0px' },
    )
    // As seções abaixo do topo montam depois (sob demanda): observa cada uma assim que aparecer.
    const watched = new Set<Element>()
    const watch = () => {
      for (const id of ['criar', 'planos', 'contratar']) {
        const el = document.getElementById(id)
        if (el && !watched.has(el)) {
          watched.add(el)
          io.observe(el)
        }
      }
    }
    watch()
    const mo = new MutationObserver(watch)
    mo.observe(document.getElementById('conteudo') ?? document.body, { childList: true, subtree: true })

    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input, textarea, select')
    const onFocusIn = (e: FocusEvent) => isField(e.target) && setTyping(true)
    const onFocusOut = (e: FocusEvent) => isField(e.target) && setTyping(false)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
      mo.disconnect()
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  const show = pastHero && !covered && !typing
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ipg-ink/92 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-300 lg:hidden',
        show ? 'translate-y-0' : 'pointer-events-none translate-y-full',
      )}
      aria-hidden={!show}
      inert={!show}
    >
      <div className="mx-auto flex max-w-md gap-2">
        <a href="#planos" onClick={jump('planos')} className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-white/20 text-[15px] font-semibold text-white">
          Ver planos
        </a>
        <a href="#contratar" onClick={jump('contratar')} className="inline-flex h-12 flex-[1.3] items-center justify-center gap-1.5 rounded-full bg-white text-[15px] font-semibold text-ipg-navy">
          Quero contratar <ArrowRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
