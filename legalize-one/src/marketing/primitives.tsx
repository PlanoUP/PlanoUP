import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { cn } from '@/utils/cn'
import { useElementWidth, useInView } from './hooks'

/** Revela o conteúdo quando ele entra na tela (transform + opacity; respeita "reduzir movimento"). */
export function Reveal({
  children,
  delay = 0,
  className,
  as = 'div',
}: {
  children: ReactNode
  delay?: number
  className?: string
  /** `li` quando o item faz parte de uma lista (mantém a semântica de lista). */
  as?: 'div' | 'li'
}) {
  const [ref, shown] = useInView<HTMLElement>()
  const props = { 'data-shown': shown, className: cn('ipg-reveal', className), style: { '--ipg-delay': `${delay}ms` } as CSSProperties }
  return as === 'li' ? (
    <li ref={ref as RefObject<HTMLLIElement>} {...props}>
      {children}
    </li>
  ) : (
    <div ref={ref as RefObject<HTMLDivElement>} {...props}>
      {children}
    </div>
  )
}

/**
 * Só monta o conteúdo quando ele chega perto da tela (as "telas" dos aparelhos têm centenas de
 * elementos; montar tudo no carregamento pesa no celular). Depois de montado, fica montado.
 */
export function LazyMount({ children, className, margin = '600px' }: { children: ReactNode; className?: string; margin?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: `${margin} 0px`, threshold: 0 })
  return (
    <div ref={ref} className={cn('size-full', className)}>
      {inView ? children : null}
    </div>
  )
}

/**
 * Renderiza uma tela real do produto numa largura "virtual" (ex.: 1280 px de notebook) e a reduz
 * para caber no dispositivo. Os componentes usam container queries, então o layout é o daquela largura.
 * `inert`: é uma vitrine — nada dentro é clicável nem recebe foco.
 */
export function ScaledScreen({ width, children, className, interactive = false }: { width: number; children: ReactNode; className?: string; interactive?: boolean }) {
  const [ref, box] = useElementWidth<HTMLDivElement>()
  const scale = box ? box / width : 0
  return (
    <div ref={ref} className={cn('relative size-full overflow-hidden', className)}>
      <div
        inert={!interactive}
        aria-hidden={!interactive}
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, transform: `scale(${scale || 0.0001})`, visibility: scale ? 'visible' : 'hidden' }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Como ScaledScreen, mas a altura acompanha o conteúdo escalado — para prévias que rolam
 * dentro de uma moldura (o personalizador). A moldura é quem tem `overflow-y-auto`.
 */
export function ScaledPage({ width, children, className }: { width: number; children: ReactNode; className?: string }) {
  const [ref, box] = useElementWidth<HTMLDivElement>()
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const el = inner.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const scale = box ? box / width : 0
  return (
    <div ref={ref} className={cn('relative w-full overflow-hidden', className)} style={{ height: height * scale || undefined }}>
      <div
        ref={inner}
        inert
        aria-hidden="true"
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, transform: `scale(${scale || 0.0001})`, visibility: scale ? 'visible' : 'hidden' }}
      >
        {children}
      </div>
    </div>
  )
}

/** Notebook em CSS puro (sem imagens): tela 16:10 + base. */
export function Laptop({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <figure className={cn('relative', className)} aria-label={label}>
      <div className="rounded-[18px] bg-gradient-to-b from-[#2a3242] to-[#11161f] p-[1.6%] shadow-[0_50px_100px_-40px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.12)]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] bg-ipg-ink ring-1 ring-black/60">{children}</div>
      </div>
      <div className="relative mx-auto h-[10px] w-[112%] -translate-x-[5.4%] rounded-b-[14px] bg-gradient-to-b from-[#c9d1de] to-[#8792a6] shadow-[0_18px_30px_-12px_rgb(0_0_0/0.6)]">
        <div className="mx-auto h-[4px] w-[16%] rounded-b-md bg-[#7d889c]" />
      </div>
    </figure>
  )
}

/** Celular em CSS puro: moldura arredondada, ilha no topo. */
export function Phone({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <figure className={cn('relative', className)} aria-label={label}>
      <div className="rounded-[2.4rem] bg-gradient-to-b from-[#2b3240] to-[#0e121a] p-[3.2%] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.14)]">
        <div className="relative aspect-[9/19.5] overflow-hidden rounded-[2rem] bg-white">
          {children}
          <div aria-hidden="true" className="absolute top-[1.6%] left-1/2 z-10 h-[3.2%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
    </figure>
  )
}

/** Tablet em CSS puro. */
export function Tablet({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <figure className={cn('relative', className)} aria-label={label}>
      <div className="rounded-[1.8rem] bg-gradient-to-b from-[#2b3240] to-[#0e121a] p-[2.6%] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85)]">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[1.2rem] bg-white">{children}</div>
      </div>
    </figure>
  )
}

export function ImpulsigoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ipg-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="1" stopColor="#0b1f4d" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#ipg-mark)" />
      <path d="M11 25.5 20 16.5l9 9" fill="none" stroke="#7dd3fc" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 18 20 11.5l6.5 6.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
      <circle cx="20" cy="30" r="2.2" fill="#38bdf8" />
    </svg>
  )
}

export function Wordmark({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-display text-[21px] font-extrabold tracking-[-0.03em]', dark ? 'text-white' : 'text-ipg-navy', className)}>
      <ImpulsigoMark className="size-9" />
      <span>
        Impulsi<span className={dark ? 'text-ipg-sky' : 'text-ipg-blue'}>go</span>
      </span>
    </span>
  )
}

/** Rótulo pequeno em caixa alta, com número de capítulo opcional. */
export function Kicker({ children, index, dark = false, className }: { children: ReactNode; index?: string; dark?: boolean; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-[12px] font-semibold tracking-[0.22em] uppercase', dark ? 'text-ipg-sky' : 'text-ipg-blue', className)}>
      {index && <span className={cn('font-display tabular-nums', dark ? 'text-white/60' : 'text-ipg-navy/70')}>{index}</span>}
      {index && <span aria-hidden="true" className={cn('h-px w-8', dark ? 'bg-white/25' : 'bg-ipg-navy/20')} />}
      {children}
    </p>
  )
}

/** Selo honesto para recursos futuros ou simulados. */
export function Soon({ children = 'Em breve', className }: { children?: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border border-amber-500/30 bg-amber-400/10 px-2 py-0.5 text-[10.5px] font-bold tracking-[0.08em] text-amber-700 uppercase', className)}>
      {children}
    </span>
  )
}
