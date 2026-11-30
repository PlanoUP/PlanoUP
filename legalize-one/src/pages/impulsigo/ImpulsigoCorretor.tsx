import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { track } from '@/lib/analytics'
import { BeforeAfter } from '@/marketing/corretor/BeforeAfter'
import { ContractForm } from '@/marketing/corretor/ContractForm'
import { CorretorHero } from '@/marketing/corretor/CorretorHero'
import { Faq } from '@/marketing/corretor/Faq'
import { Features } from '@/marketing/corretor/Features'
import { HowItWorks } from '@/marketing/corretor/HowItWorks'
import { LivePanel } from '@/marketing/corretor/LivePanel'
import { MobileCta } from '@/marketing/corretor/MobileCta'
import { Pains } from '@/marketing/corretor/Pains'
import { Plans } from '@/marketing/corretor/Plans'
import { SiteBuilder } from '@/marketing/corretor/SiteBuilder'
import { Templates } from '@/marketing/corretor/Templates'
import { ImpulsigoLayout } from '@/marketing/ImpulsigoLayout'
import { FOUNDERS_OFFER, foundersPreviewRequested } from '@/marketing/offer'
import { Kicker, Reveal } from '@/marketing/primitives'
import { StoryScroll } from '@/marketing/sections/StoryScroll'
import { useHashScroll } from '@/marketing/useHashScroll'
import { useDeferredRest } from '@/marketing/useDeferred'
import { useImpulsigoMeta } from '@/marketing/useImpulsigoMeta'

let viewed = false

/** Página do produto Impulsigo Corretor (impulsigo.vercel.app/corretores). */
export default function ImpulsigoCorretor() {
  const { search } = useLocation()
  useImpulsigoMeta({
    title: 'Impulsigo Corretor · Você vende imóveis. Nós elevamos a sua imagem.',
    description:
      'Página profissional, vitrine de imóveis, funil de clientes e indicadores para corretores autônomos. Veja como seria o seu site e teste o painel ao vivo.',
    path: '/corretores',
  })
  useHashScroll()
  const rest = useDeferredRest()
  useEffect(() => {
    // Um evento por carregamento da página (o modo de desenvolvimento monta os efeitos duas vezes).
    if (viewed) return
    viewed = true
    track('impulsigo_demo_viewed', { page: 'corretores' })
  }, [])

  return (
    <ImpulsigoLayout tone="dark" cta={{ label: 'Veja como seria o seu site', to: '/corretores#criar' }} bottomBar={rest ? <MobileCta /> : null}>
      <CorretorHero />
      {/* Espaço reservado enquanto o resto monta (o rodapé não sobe para a tela e depois desce). */}
      {!rest && <div aria-hidden="true" className="h-[150vh]" />}
      {rest && (
        <>
          <StoryScroll
            heading={
              <Reveal>
                <Kicker index="01">A sua página profissional</Kicker>
                <h2 className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
                  Role e veja o que o seu cliente vai encontrar.
                </h2>
              </Reveal>
            }
          />
          <Pains />
          <BeforeAfter />
          <LivePanel />
          <SiteBuilder />
          <Features />
          <Templates />
          <Plans />
          <HowItWorks />
          <Faq />
          <ContractForm foundersVisible={FOUNDERS_OFFER.enabled || foundersPreviewRequested(search)} />
        </>
      )}
    </ImpulsigoLayout>
  )
}
