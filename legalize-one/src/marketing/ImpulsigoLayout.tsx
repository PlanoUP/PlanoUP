import { ArrowRight, Menu, X } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import './marketing.css'
import { imobiliariasHref } from './links'
import { Wordmark } from './primitives'
import { goToSection, type PageSection } from './sectionNav'
import { usePauseOffscreen } from './usePauseOffscreen'
import { useScrollSpy } from './useScrollSpy'

const YEAR = new Date().getFullYear()


/** Outras páginas da marca (menu do celular e rodapé). */
const PAGES = [
  { label: 'Impulsigo (empresa)', to: '/inicio' },
  { label: 'Impulsigo Corretor', to: '/corretores' },
  { label: 'Impulsigo Imobiliária', href: 'imobiliarias' },
  { label: 'Demonstração completa do painel', to: '/demonstracao', external: true },
] as const

const GROUPS: PageSection['group'][] = ['Conhecer', 'Experimentar', 'Decidir']

/**
 * Moldura das páginas da Impulsigo: cabeçalho com âncoras e indicação da seção atual (scroll spy),
 * menu do celular organizado por interesse e rodapé. `tone="dark"` = página que começa sobre fundo escuro.
 */
export function ImpulsigoLayout({
  children,
  tone = 'dark',
  cta,
  bottomBar,
  sections = [],
  links = [],
}: {
  children: ReactNode
  tone?: 'dark' | 'light'
  /** Ação principal do cabeçalho; `section` rola até a seção da própria página. */
  cta: { label: string; section?: string; to?: string }
  /** Barra fixa inferior do celular (a página reserva espaço no rodapé para ela). */
  bottomBar?: ReactNode
  /** Seções da página (âncoras do cabeçalho e do menu). */
  sections?: PageSection[]
  /** Links para outras páginas exibidos no cabeçalho do computador, depois das seções. */
  links?: { label: string; to: string; external?: boolean }[]
}) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const active = useScrollSpy(sections.map((s) => s.id))
  usePauseOffscreen()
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
  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    // espera o menu fechar (a página volta a rolar) antes de ir até a seção
    requestAnimationFrame(() => goToSection(id))
  }
  const ctaEl = (className: string, onClick?: () => void) =>
    cta.section ? (
      <a href={`#${cta.section}`} onClick={go(cta.section)} className={className}>
        {cta.label}
        <ArrowRight className="size-4" aria-hidden="true" />
      </a>
    ) : (
      <Link to={cta.to ?? '/corretores'} onClick={onClick} className={className}>
        {cta.label}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    )
  const pageLink = (n: (typeof PAGES)[number] | { label: string; to: string; external?: boolean }, className: string) =>
    'href' in n ? (
      <a key={n.label} href={imobiliariasHref()} className={className}>
        {n.label}
      </a>
    ) : 'external' in n && n.external ? (
      <a key={n.label} href={n.to} className={className}>
        {n.label}
      </a>
    ) : (
      <Link key={n.label} to={n.to} className={className} onClick={() => setOpen(false)}>
        {n.label}
      </Link>
    )

  const desktopItem = cn(
    'relative inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium transition-colors outline-offset-2',
    dark ? 'text-white/75 hover:text-white' : 'text-ipg-mute hover:text-ipg-navy',
  )

  return (
    <div className="min-h-dvh overflow-x-clip bg-white font-sans text-ipg-navy antialiased">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,backdrop-filter] duration-300',
          scrolled ? 'bg-white/85 shadow-[0_1px_0_rgb(11_31_77/0.08)] backdrop-blur-xl' : 'bg-transparent',
        )}
      >
        <div className="mx-auto flex h-[60px] max-w-[1280px] items-center justify-between gap-3 px-4 sm:h-[68px] sm:px-8">
          <Link to="/inicio" aria-label="Impulsigo — início" className="flex min-h-11 shrink-0 items-center">
            <Wordmark dark={dark} />
          </Link>
          <nav aria-label="Seções da página" className="hidden items-center xl:flex">
            {sections
              .filter((s) => !s.menuOnly)
              .map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={go(s.id)}
                  aria-current={active === s.id ? 'location' : undefined}
                  className={cn(desktopItem, active === s.id && (dark ? 'text-white' : 'text-ipg-navy'))}
                >
                  {s.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-3 bottom-1.5 h-[2px] origin-left rounded-full bg-ipg-sky transition-transform duration-300',
                      active === s.id ? 'scale-x-100' : 'scale-x-0',
                    )}
                  />
                </a>
              ))}
            {links.length > 0 && sections.length > 0 && <span aria-hidden="true" className={cn('mx-2 h-5 w-px', dark ? 'bg-white/20' : 'bg-ipg-navy/15')} />}
            {links.map((l) => pageLink(l, desktopItem))}
          </nav>
          <div className="flex items-center gap-2">
            {ctaEl(
              cn(
                'hidden h-11 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors sm:inline-flex',
                dark ? 'bg-white text-ipg-navy hover:bg-ipg-ice' : 'bg-ipg-navy text-white hover:bg-ipg-blue',
              ),
            )}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={open}
              aria-controls="menu-impulsigo"
              className={cn('flex size-11 items-center justify-center rounded-full xl:hidden', dark ? 'text-white' : 'text-ipg-navy')}
            >
              <Menu className="size-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          id="menu-impulsigo"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="ipg-sheet fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-ipg-ink pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-white"
        >
          <div className="flex h-[60px] shrink-0 items-center justify-between px-4">
            <Wordmark dark />
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" autoFocus className="flex size-11 items-center justify-center rounded-full">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 px-5 pt-2" aria-label="Seções da página">
            {GROUPS.map((g, gi) => {
              const items = sections.filter((s) => s.group === g)
              if (!items.length) return null
              return (
                <div key={g} className="ipg-pop mt-4 first:mt-0" style={{ animationDelay: `${gi * 70}ms` }}>
                  <p className="text-[11.5px] font-semibold tracking-[0.2em] text-white/55 uppercase">{g}</p>
                  <ul className="mt-1">
                    {items.map((s) => (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          onClick={go(s.id)}
                          aria-current={active === s.id ? 'location' : undefined}
                          className="flex min-h-12 items-center justify-between border-b border-white/8 font-display text-[22px] font-bold tracking-[-0.02em]"
                        >
                          {s.label}
                          {active === s.id && (
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-normal text-ipg-sky">
                              <span className="size-1.5 rounded-full bg-ipg-sky" /> Você está aqui
                            </span>
                          )}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            <div className="ipg-pop mt-6" style={{ animationDelay: '240ms' }}>
              <p className="text-[11.5px] font-semibold tracking-[0.2em] text-white/55 uppercase">Outras páginas</p>
              <ul className="mt-1">
                {PAGES.filter((p) => !('to' in p) || p.to !== window.location.pathname).map((p) => (
                  <li key={p.label}>{pageLink(p, 'flex min-h-11 items-center text-[16px] text-white/80')}</li>
                ))}
              </ul>
            </div>
          </nav>
          <div className="sticky bottom-0 bg-ipg-ink p-5">
            {ctaEl('flex h-14 items-center justify-center gap-2 rounded-full bg-ipg-sky text-[16px] font-semibold text-ipg-ink', () => setOpen(false))}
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
