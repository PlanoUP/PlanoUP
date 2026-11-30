import { ArrowRight, Menu, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import './marketing.css'
import { imobiliariasHref } from './links'
import { Wordmark } from './primitives'

const YEAR = new Date().getFullYear()


const NAV = [
  { label: 'Soluções', to: '/inicio#solucoes' },
  { label: 'Impulsigo Corretor', to: '/corretores' },
  { label: 'Imobiliárias', href: 'imobiliarias' },
  { label: 'Demonstração', to: '/demonstracao', external: true },
] as const

/**
 * Moldura das páginas da Impulsigo (empresa e produtos): cabeçalho que ganha fundo ao rolar,
 * menu de tela cheia no celular e rodapé. `tone="dark"` = página que começa sobre fundo escuro.
 */
export function ImpulsigoLayout({
  children,
  tone = 'dark',
  cta,
  bottomBar,
}: {
  children: ReactNode
  tone?: 'dark' | 'light'
  cta?: { label: string; to: string }
  /** Barra fixa inferior do celular (a página reserva espaço no rodapé para ela). */
  bottomBar?: ReactNode
}) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let frame = 0
    const on = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > 24))
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', on)
    }
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [open])

  const dark = tone === 'dark' && !scrolled
  const action = cta ?? { label: 'Experimente na prática', to: '/corretores#criar' }

  const link = (n: (typeof NAV)[number], className: string, onClick?: () => void) =>
    'href' in n ? (
      <a key={n.label} href={imobiliariasHref()} className={className} onClick={onClick}>
        {n.label}
      </a>
    ) : 'external' in n ? (
      <a key={n.label} href={n.to} className={className} onClick={onClick}>
        {n.label}
      </a>
    ) : (
      <Link key={n.label} to={n.to} className={className} onClick={onClick}>
        {n.label}
      </Link>
    )

  return (
    <div className="min-h-dvh overflow-x-clip bg-white font-sans text-ipg-navy antialiased">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300',
          scrolled ? 'bg-white/85 shadow-[0_1px_0_rgb(11_31_77/0.08)] backdrop-blur-xl' : 'bg-transparent',
        )}
      >
        <div className="mx-auto flex h-[60px] max-w-[1240px] items-center justify-between gap-4 px-4 sm:h-[68px] sm:px-8">
          <Link to="/inicio" aria-label="Impulsigo — início" className="flex min-h-11 items-center">
            <Wordmark dark={dark} />
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-8 lg:flex">
            {NAV.map((n) =>
              link(n, cn('inline-flex min-h-11 items-center text-[14.5px] font-medium transition-colors', dark ? 'text-white/70 hover:text-white' : 'text-ipg-mute hover:text-ipg-navy')),
            )}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to={action.to}
              className={cn(
                'hidden h-11 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors sm:inline-flex',
                dark ? 'bg-white text-ipg-navy hover:bg-ipg-ice' : 'bg-ipg-navy text-white hover:bg-ipg-blue',
              )}
            >
              {action.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={open}
              className={cn('flex size-11 items-center justify-center rounded-full lg:hidden', dark ? 'text-white' : 'text-ipg-navy')}
            >
              <Menu className="size-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[70] flex flex-col bg-ipg-ink text-white">
          <div className="flex h-[60px] items-center justify-between px-4">
            <Wordmark dark />
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" autoFocus className="flex size-11 items-center justify-center rounded-full">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-5 pt-6" aria-label="Principal">
            {NAV.map((n, i) => (
              <div key={n.label} className="ipg-pop" style={{ animationDelay: `${i * 60}ms` }}>
                {link(n, 'block border-b border-white/10 py-5 font-display text-[30px] font-bold tracking-[-0.03em]', () => setOpen(false))}
              </div>
            ))}
          </nav>
          <div className="p-5">
            <Link to={action.to} onClick={() => setOpen(false)} className="flex h-14 items-center justify-center gap-2 rounded-full bg-ipg-sky text-[16px] font-semibold text-ipg-ink">
              {action.label}
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      <main id="conteudo">{children}</main>
      {bottomBar}

      <footer className={cn('bg-ipg-ink text-white/65', bottomBar ? 'pb-24 lg:pb-0' : undefined)}>
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Wordmark dark />
            <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed">
              Tecnologia para a profissionalização digital de profissionais autônomos e empresas. Presença, gestão comercial e inteligência de
              negócio em uma única estrutura.
            </p>
          </div>
          <div>
            <p className="text-[12px] font-semibold tracking-[0.2em] text-white/60 uppercase">Produtos</p>
            <ul className="mt-3 text-[15px]">
              <li>
                <Link to="/corretores" className="inline-flex min-h-11 items-center hover:text-white">
                  Impulsigo Corretor
                </Link>
              </li>
              <li>
                <a href={imobiliariasHref()} className="inline-flex min-h-11 items-center hover:text-white">
                  Impulsigo Imobiliária
                </a>
              </li>
              <li>
                <a href="/demonstracao" className="inline-flex min-h-11 items-center hover:text-white">
                  Demonstração ao vivo
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-[12px] font-semibold tracking-[0.2em] text-white/60 uppercase">Transparência</p>
            <p className="mt-4 text-[13.5px] leading-relaxed">
              Pessoas, imóveis e números exibidos nas demonstrações são ilustrativos. O personagem "Lucas Andrade" é demonstrativo, com foto criada
              por IA.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-3 px-5 py-6 text-[13px] sm:px-8">
            <span>© {YEAR} Impulsigo</span>
            <a href="/privacidade" className="inline-flex min-h-11 items-center hover:text-white">
              Privacidade
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
