import { BellRing } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { Kicker, Laptop, ScaledScreen } from '../primitives'
import { CatalogScreen, CrmScreen, PropertyScreen, ResultsScreen, SiteScreen } from '../screens/screens'

interface Moment {
  id: string
  kicker: string
  title: string
  text: string
  points: string[]
  screen: ReactNode
  overlay?: ReactNode
}

const MOMENTS: Moment[] = [
  {
    id: 'identidade',
    kicker: 'Sua identidade',
    title: 'Uma página que apresenta você antes da primeira ligação.',
    text: 'Foto, CRECI, especialidades e regiões de atuação em um endereço próprio para o Instagram, o cartão e a placa.',
    points: ['Endereço profissional', 'Editável pelo celular', 'Três estilos de apresentação'],
    screen: <SiteScreen />,
  },
  {
    id: 'portfolio',
    kicker: 'Seu portfólio',
    title: 'Seus imóveis organizados como numa vitrine.',
    text: 'Busca, filtros e cartões com fotos. O endereço exato só aparece se você quiser.',
    points: ['Filtros por tipo e finalidade', 'Fotos otimizadas', 'Link individual por imóvel'],
    screen: <CatalogScreen />,
  },
  {
    id: 'clientes',
    kicker: 'Seus clientes',
    title: 'Cada interessado chega com nome, imóvel e origem.',
    text: 'WhatsApp e formulário em cada imóvel. O contato cai no painel na hora, com o imóvel que despertou o interesse.',
    points: ['Formulário e WhatsApp', 'Origem do contato (Instagram, Google, placa)', 'Aviso de contato novo'],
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
    kicker: 'Sua gestão',
    title: 'Do primeiro contato à proposta, em um funil que você entende.',
    text: 'Arraste o cliente de etapa no computador ou mude pelo celular. Cada movimento fica registrado no histórico.',
    points: ['8 etapas do funil', 'Lembretes de quem espera resposta', 'Histórico automático'],
    screen: <CrmScreen />,
  },
  {
    id: 'resultados',
    kicker: 'Seus resultados',
    title: 'Saiba o que está funcionando, sem achismo.',
    text: 'Visitantes, imóveis mais vistos, origem do tráfego e conversão por imóvel. Clique no WhatsApp não é contado como venda.',
    points: ['Gráficos por período', 'Origem dos visitantes', 'Potencial de cada imóvel'],
    screen: <ResultsScreen />,
  },
]

/**
 * Narrativa por rolagem: o notebook fica fixo (sticky) e a tela muda conforme o texto ativo.
 * A rolagem é a nativa do navegador (nada é bloqueado); a troca usa só opacity/transform.
 */
export function StoryScroll({ dark = false, heading }: { dark?: boolean; heading?: ReactNode }) {
  const [active, setActive] = useState(0)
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
    <section className={cn('relative', dark ? 'bg-ipg-ink text-white' : 'bg-ipg-paper text-ipg-navy')} aria-label="Como a plataforma funciona">
      {heading && <div className="mx-auto max-w-[1240px] px-5 pt-24 sm:px-8">{heading}</div>}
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
                      <ScaledScreen width={1280}>{m.screen}</ScaledScreen>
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
              className="flex min-h-[64vh] flex-col justify-center py-10 lg:min-h-[86vh]"
            >
              <Kicker index={`0${i + 1}`} dark={dark}>
                {m.kicker}
              </Kicker>
              <h3
                className={cn(
                  'mt-5 font-display text-[32px] leading-[1.04] font-bold tracking-[-0.035em] transition-opacity duration-500 sm:text-[44px]',
                  i === active ? 'opacity-100' : 'opacity-35',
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
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
