import { Play, Rotate3d } from 'lucide-react'
import { useTourLauncher } from '@/components/tour/useTourLauncher'
import { prefetchImmersiveTour } from '@/components/tour/prefetch'
import { SmartImage } from '@/components/ui/SmartImage'
import { tours } from '@/data/tours'
import { resizeImage } from '@/lib/images'
import { TEMPLATES } from '../demoData'
import { Kicker, Laptop, LazyMount, Phone, Reveal, ScaledScreen } from '../primitives'
import { SiteScreen } from '../screens/screens'
import { DEMO_SITE } from '../siteConfig'

/** Os três modelos lado a lado + a experiência premium (tour 360° real do produto). */
export function Templates() {
  const tour = tours[0]
  const launcher = useTourLauncher(tour, { placement: 'impulsigo_corretor' })
  const cover = tour?.scenes[0]

  return (
    <section className="bg-ipg-paper py-16 sm:py-24 lg:py-32" aria-labelledby="modelos-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal>
          <Kicker index="07">Modelos</Kicker>
          <h2 id="modelos-titulo" className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
            Três estilos. A sua identidade em qualquer um.
          </h2>
        </Reveal>
        <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:mt-14 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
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
                  No plano Premium, seus imóveis podem ter tour 360° e modelo 3D — o cliente percorre os ambientes antes de marcar a visita. Abra o tour de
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
