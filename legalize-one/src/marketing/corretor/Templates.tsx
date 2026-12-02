import { Building2, FileSpreadsheet, Play, Receipt, Rotate3d, ShieldCheck, Smartphone } from 'lucide-react'
import { useTourLauncher } from '@/components/tour/useTourLauncher'
import { prefetchImmersiveTour } from '@/components/tour/prefetch'
import { SmartImage } from '@/components/ui/SmartImage'
import { tours } from '@/data/tours'
import { resizeImage } from '@/lib/images'
import { TEMPLATES } from '../demoData'
import { Kicker, Laptop, LazyMount, Phone, Reveal, ScaledScreen } from '../primitives'
import { SiteScreen } from '../screens/screens'
import { DEMO_SITE } from '../siteConfig'

const DIFERENCIAIS = [
  { icon: Building2, title: 'Feita para o mercado imobiliário', text: 'CRECI, regiões, vitrine, página de imóvel e funil já no formato que o corretor usa, diferente de um construtor de sites genérico.' },
  { icon: ShieldCheck, title: 'Você aprova antes de ir ao ar', text: 'Montamos a página com você. Nada é publicado sem a sua aprovação.' },
  { icon: FileSpreadsheet, title: 'Seus dados são seus', text: 'Contatos e imóveis podem ser exportados em planilha quando você quiser.' },
  { icon: Smartphone, title: 'O painel no seu bolso', text: 'Tudo funciona pelo celular, e o painel pode ficar na tela inicial como um app.' },
  { icon: Rotate3d, title: 'Apresentação premium', text: 'Tour 360° e modelo 3D para os imóveis que pedem mais impacto (planos Pro e 360°).' },
  { icon: Receipt, title: 'Sem surpresa na cobrança', text: 'Implantação e mensalidade com valores publicados nesta página. Nada é cobrado automaticamente.' },
]

/** Diferenciais + os três modelos + a experiência premium (tour 360° real do produto). Carregado sob demanda. */
export default function Templates() {
  const tour = tours[0]
  const launcher = useTourLauncher(tour, { placement: 'impulsigo_corretor' })
  const cover = tour?.scenes[0]

  return (
    <section id="diferenciais" className="bg-ipg-paper py-16 sm:py-24 lg:py-32" aria-labelledby="diferenciais-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="06">Por que a Impulsigo</Kicker>
          <h2 id="diferenciais-titulo" className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            Feita para o dia a dia de quem vende imóveis.
          </h2>
        </Reveal>
        <ul className="mt-10 grid gap-x-8 gap-y-6 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {DIFERENCIAIS.map((d, i) => (
            <Reveal as="li" key={d.title} delay={(i % 3) * 70} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-ipg-blue shadow-[0_10px_30px_-18px_rgb(11_31_77/0.5)] ring-1 ring-ipg-navy/8">
                <d.icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-[18px] font-bold tracking-[-0.01em]">{d.title}</span>
                <span className="mt-1 block text-[14.5px] leading-relaxed text-ipg-mute">{d.text}</span>
              </span>
            </Reveal>
          ))}
        </ul>
        <h3 className="mt-16 font-display text-[26px] font-bold tracking-[-0.03em] sm:mt-20 sm:text-[32px]">Três estilos para aplicar a sua identidade.</h3>
        <p className="mt-2 text-[15px] text-ipg-mute">Você escolhe o modelo e aplica suas cores e sua logo. Deslize para ver os três.</p>
        <div className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:mt-8 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
          {TEMPLATES.map((t, i) => (
            <Reveal key={t.id} delay={i * 90} className="w-[84%] shrink-0 snap-start md:w-auto">
              <div className="relative pb-10">
                <Laptop label={`Modelo ${t.name} no computador`}>
                  <LazyMount>
                    <ScaledScreen width={1280}>
                      <SiteScreen cfg={{ ...DEMO_SITE, template: t.id }} />
                    </ScaledScreen>
                  </LazyMount>
                </Laptop>
                <div className="absolute right-[4%] bottom-0 w-[26%]">
                  <Phone label={`Modelo ${t.name} no celular`}>
                    <LazyMount>
                      <ScaledScreen width={390}>
                        <SiteScreen cfg={{ ...DEMO_SITE, template: t.id }} showProperties={1} />
                      </ScaledScreen>
                    </LazyMount>
                  </Phone>
                </div>
              </div>
              <p className="mt-6 text-[13px] font-bold tracking-[0.16em] text-ipg-navy">{t.name}</p>
              <p className="mt-1 text-[15px] text-ipg-mute">{t.tagline}</p>
            </Reveal>
          ))}
        </div>

        {/* Experiência premium */}
        {tour && (
          <Reveal className="mt-20">
            <div className="relative overflow-hidden rounded-[32px] bg-ipg-ink text-white">
              <SmartImage src={resizeImage(cover?.image ?? '', 1600)} alt="" fallback={cover?.fallback ?? 'living'} className="absolute inset-0 opacity-60" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ipg-ink via-ipg-ink/80 to-transparent" />
              <div className="relative max-w-[34rem] p-8 sm:p-14">
                <p className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-ipg-sky uppercase">
                  <Rotate3d className="size-4" aria-hidden="true" /> Experiência premium
                </p>
                <h3 className="mt-4 font-display text-[32px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[44px]">Leve o cliente para dentro do imóvel.</h3>
                <p className="mt-4 text-[16px] leading-relaxed text-white/70">
                  Nos planos Pro e 360°, seus imóveis podem ter tour 360° e modelo 3D, para o cliente percorrer os ambientes antes de marcar a visita. Abra o tour de
                  exemplo:
                </p>
                <button
                  type="button"
                  onClick={() => launcher.open()}
                  onPointerEnter={prefetchImmersiveTour}
                  onFocus={prefetchImmersiveTour}
                  className="mt-7 inline-flex h-13 items-center gap-2 rounded-full bg-white px-6 text-[15.5px] font-semibold text-ipg-navy transition hover:bg-ipg-ice"
                >
                  <Play className="size-4" aria-hidden="true" /> Abrir o tour 360° de exemplo
                </button>
                <p className="mt-4 text-[12.5px] text-white/50">Imóvel de demonstração. Tour profissional de um imóvel específico é orçado à parte.</p>
              </div>
            </div>
          </Reveal>
        )}
      </div>
      {launcher.element}
    </section>
  )
}
