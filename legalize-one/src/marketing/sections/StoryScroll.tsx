import { ArrowLeft, ArrowRight, BadgeCheck, BellRing } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { cn } from '@/utils/cn'
import { Kicker, Laptop, ScaledScreen } from '../primitives'
import { CatalogScreen, CrmScreen, PropertyScreen, ResultsScreen, SiteScreen } from '../screens/screens'

interface Moment {
  id: string
  kicker: string
  title: string
  text: string
  points: string[]
  /** Em quais planos o item está (transparência comercial). */
  plan: string
  screen: ReactNode
  overlay?: ReactNode
}

const MOMENTS: Moment[] = [
  {
    id: 'identidade',
    kicker: 'Página profissional',
    title: 'Uma página que apresenta você antes da primeira ligação.',
    text: 'Foto, CRECI, especialidades e regiões de atuação em um endereço próprio para o Instagram, o cartão e a placa.',
    points: ['Endereço profissional', 'Editável pelo celular', 'Três estilos de apresentação'],
    plan: 'Presença Pro e Premium',
    screen: <SiteScreen />,
  },
  {
    id: 'portfolio',
    kicker: 'Catálogo de imóveis',
    title: 'Seus imóveis organizados como numa vitrine.',
    text: 'Busca, filtros e cartões com fotos. O endereço exato só aparece se você quiser.',
    points: ['Filtros por tipo e finalidade', 'Fotos otimizadas', 'Cadastro pelo celular'],
    plan: 'Presença Pro e Premium',
    screen: <CatalogScreen />,
  },
  {
    id: 'clientes',
    kicker: 'Página de cada imóvel e divulgação',
    title: 'Cada imóvel com link próprio, e cada interessado chega com nome e origem.',
    text: 'Mande o link no WhatsApp ou no Instagram. O contato cai no painel com o imóvel que despertou o interesse e de onde a pessoa veio.',
    points: ['Link para divulgar', 'WhatsApp e formulário', 'Origem do contato', 'Tour 360° (Premium)'],
    plan: 'Presença Pro e Premium · tour 360° e 3D no Premium',
    screen: <PropertyScreen />,
    overlay: (
      <div className="ipg-pop absolute top-[8%] right-[4%] w-[46%] rounded-2xl bg-white/95 p-3 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)] ring-1 ring-black/5 backdrop-blur sm:p-4">
        <p className="flex items-center gap-2 text-[10px] font-semibold tracking-wide text-ipg-blue uppercase sm:text-[11px]">
          <BellRing className="size-3.5" aria-hidden="true" /> Novo contato · agora
        </p>
        <p className="mt-1 text-[12px] font-bold text-ipg-navy sm:text-[14px]">Carla Mendes quer visitar</p>
        <p className="text-[11px] text-ipg-mute sm:text-[12.5px]">Casa em condomínio · via Instagram</p>
      </div>
    ),
  },
  {
    id: 'gestao',
    kicker: 'CRM e gestão comercial',
    title: 'Do primeiro contato ao fechamento, em um funil que você entende.',
    text: 'Arraste o cliente de etapa no computador ou mude pelo celular. A agenda mostra quem espera resposta, as visitas e as propostas.',
    points: ['Funil de contatos', 'Agenda de retornos e visitas', 'Exportação em planilha'],
    plan: 'Presença Pro e Premium · painel avançado no Premium',
    screen: <CrmScreen />,
  },
  {
    id: 'resultados',
    kicker: 'Indicadores',
    title: 'Saiba o que está funcionando, sem achismo.',
    text: 'Visitantes, imóveis mais vistos e de onde veio cada contato. Um clique no WhatsApp não conta como venda.',
    points: ['Gráficos por período', 'Origem dos visitantes', 'Imóveis mais vistos'],
    plan: 'Essenciais no Presença Pro · painel comercial avançado no Premium',
    screen: <ResultsScreen />,
  },
]

/**
 * Narrativa por rolagem: o notebook fica fixo (sticky) e a tela muda conforme o texto ativo.
 * A rolagem é a nativa do navegador (nada é bloqueado); a troca usa só opacity/transform.
 */
export function StoryScroll(props: { dark?: boolean; heading?: ReactNode; id?: string }) {
  // Celular e tablet: carrossel de deslizar (mais curto e natural ao toque). Computador: narrativa por rolagem.
  return useIsDesktop() ? <StickyStory {...props} /> : <StoryCarousel {...props} />
}

function StickyStory({ dark = false, heading, id }: { dark?: boolean; heading?: ReactNode; id?: string }) {
  const [active, setActive] = useState(0)
  // Monta cada tela só quando ela está perto de aparecer (menos trabalho no carregamento).
  const [mounted, setMounted] = useState(() => new Set([0, 1]))
  if (!mounted.has(active) || !mounted.has(active + 1)) setMounted(new Set([...mounted, active, active + 1]))
  const refs = useRef<(HTMLElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    for (const el of refs.current) if (el) io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id={id} className={cn('relative', dark ? 'bg-ipg-ink text-white' : 'bg-ipg-paper text-ipg-navy')} aria-label="O que você recebe">
      {heading && <div className="mx-auto max-w-[1240px] px-5 pt-16 sm:px-8 lg:pt-24">{heading}</div>}
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        {/* Dispositivo fixo: no celular, no topo (metade da tela); no computador, à direita */}
        <div className="sticky top-[76px] z-10 order-1 -mx-5 px-5 pt-4 pb-6 lg:order-2 lg:top-[14vh] lg:mx-0 lg:h-[72vh] lg:px-0 lg:pt-0">
          <div className={cn('absolute inset-x-0 -top-4 bottom-0 lg:hidden', dark ? 'bg-ipg-ink/92' : 'bg-ipg-paper/92', 'backdrop-blur')} aria-hidden="true" />
          <div className="relative mx-auto max-w-[640px] lg:flex lg:h-full lg:items-center">
            <div className="w-full [perspective:1600px]">
              <div
                className="transition-transform duration-1000 [transform-style:preserve-3d] motion-reduce:transition-none"
                style={{ transform: `rotateY(${active % 2 ? 4 : -4}deg) rotateX(4deg)` }}
              >
                <Laptop label="Notebook mostrando a plataforma">
                  {MOMENTS.map((m, i) => (
                    <div key={m.id} data-active={i === active} className="ipg-screen-layer absolute inset-0">
                      {mounted.has(i) && <ScaledScreen width={1280}>{m.screen}</ScaledScreen>}
                      {i === active && m.overlay}
                    </div>
                  ))}
                </Laptop>
              </div>
            </div>
            {/* Indicador de progresso */}
            <ol className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 gap-1.5 lg:-bottom-6" aria-hidden="true">
              {MOMENTS.map((m, i) => (
                <li key={m.id} className={cn('h-1 rounded-full transition-all duration-500', i === active ? 'w-8 bg-ipg-sky' : cn('w-3', dark ? 'bg-white/20' : 'bg-ipg-navy/15'))} />
              ))}
            </ol>
          </div>
        </div>

        <div className="order-2 lg:order-1">
          {MOMENTS.map((m, i) => (
            <article
              key={m.id}
              ref={(el) => {
                refs.current[i] = el
              }}
              data-index={i}
              className="flex min-h-[64vh] flex-col justify-center py-10 lg:min-h-[68vh]"
            >
              <Kicker index={`0${i + 1}`} dark={dark}>
                {m.kicker}
              </Kicker>
              <h3
                className={cn(
                  'mt-5 font-display text-[32px] leading-[1.04] font-bold tracking-[-0.035em] transition-opacity duration-500 sm:text-[44px]',
                  i === active ? 'opacity-100' : 'opacity-60',
                )}
              >
                {m.title}
              </h3>
              <p className={cn('mt-4 max-w-md text-[17px] leading-relaxed', dark ? 'text-white/65' : 'text-ipg-mute')}>{m.text}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {m.points.map((p) => (
                  <li
                    key={p}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-[13px] font-medium',
                      dark ? 'border-white/15 text-white/80' : 'border-ipg-navy/12 bg-white text-ipg-navy',
                    )}
                  >
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-center gap-2 text-[13px] font-semibold text-ipg-blue">
                <BadgeCheck className="size-4" aria-hidden="true" /> {m.plan}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Versão de toque: um cartão por momento, deslizando para o lado (scroll-snap nativo). */
function StoryCarousel({ dark = false, heading, id }: { dark?: boolean; heading?: ReactNode; id?: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const go = (i: number) => {
    const el = track.current?.children[i] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })
  }
  const onScroll = () => {
    const el = track.current
    if (!el) return
    const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1
    setIndex(Math.max(0, Math.min(MOMENTS.length - 1, Math.round(el.scrollLeft / (w + 12)))))
  }
  return (
    <section id={id} className={cn('relative py-14 sm:py-20', dark ? 'bg-ipg-ink text-white' : 'bg-ipg-paper text-ipg-navy')} aria-label="O que você recebe">
      {heading && <div className="mx-auto max-w-[1240px] px-5 sm:px-8">{heading}</div>}
      <div
        ref={track}
        onScroll={onScroll}
        className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-5 pb-2 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carrossel"
      >
        {MOMENTS.map((m, i) => (
          <article
            key={m.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${MOMENTS.length}: ${m.kicker}`}
            className={cn('w-[86%] max-w-[460px] shrink-0 snap-start overflow-hidden rounded-[22px] ring-1', dark ? 'bg-white/5 ring-white/10' : 'bg-white ring-ipg-navy/8')}
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-ipg-ink">
              {Math.abs(i - index) <= 1 && <ScaledScreen width={1280}>{m.screen}</ScaledScreen>}
            </div>
            <div className="p-5">
              <Kicker index={`0${i + 1}`} dark={dark}>
                {m.kicker}
              </Kicker>
              <h3 className="mt-3 font-display text-[23px] leading-[1.1] font-bold tracking-[-0.03em]">{m.title}</h3>
              <p className={cn('mt-2.5 text-[15.5px] leading-relaxed', dark ? 'text-white/70' : 'text-ipg-mute')}>{m.text}</p>
              <p className="mt-3 flex items-start gap-2 text-[13px] font-semibold text-ipg-blue">
                <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {m.plan}
              </p>
            </div>
          </article>
        ))}
      </div>
      <div className="mx-auto mt-4 flex max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <ol className="flex gap-1.5" aria-hidden="true">
          {MOMENTS.map((m, i) => (
            <li key={m.id} className={cn('h-1.5 rounded-full transition-all duration-300', i === index ? 'w-7 bg-ipg-blue' : cn('w-2.5', dark ? 'bg-white/25' : 'bg-ipg-navy/20'))} />
          ))}
        </ol>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => go(Math.max(0, index - 1))}
            disabled={index === 0}
            aria-label="Momento anterior"
            className={cn('flex size-11 items-center justify-center rounded-full ring-1 transition disabled:opacity-30', dark ? 'ring-white/20' : 'bg-white ring-ipg-navy/12')}
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(Math.min(MOMENTS.length - 1, index + 1))}
            disabled={index === MOMENTS.length - 1}
            aria-label="Próximo momento"
            className={cn('flex size-11 items-center justify-center rounded-full ring-1 transition disabled:opacity-30', dark ? 'ring-white/20' : 'bg-white ring-ipg-navy/12')}
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
