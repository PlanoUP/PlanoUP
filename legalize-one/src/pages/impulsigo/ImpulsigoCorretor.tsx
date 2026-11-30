import { Suspense, lazy, useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { track } from '@/lib/analytics'
import { ContractForm } from '@/marketing/corretor/ContractForm'
import { CorretorHero } from '@/marketing/corretor/CorretorHero'
import { DemoSection } from '@/marketing/corretor/DemoSection'
import { Faq } from '@/marketing/corretor/Faq'
import { HowItWorks } from '@/marketing/corretor/HowItWorks'
import { MobileCta } from '@/marketing/corretor/MobileCta'
import { Pains } from '@/marketing/corretor/Pains'
import { Plans } from '@/marketing/corretor/Plans'
import { ImpulsigoLayout } from '@/marketing/ImpulsigoLayout'
import { FOUNDERS_OFFER, foundersPreviewRequested } from '@/marketing/offer'
import { Kicker, Reveal } from '@/marketing/primitives'
import type { PageSection } from '@/marketing/sectionNav'
import { useDeferredRest } from '@/marketing/useDeferred'
import { useHashScroll } from '@/marketing/useHashScroll'
import { useImpulsigoMeta } from '@/marketing/useImpulsigoMeta'

// Seções pesadas (telas de aparelhos, comparador, personalizador, modelos) em arquivos à parte.
const StoryScroll = lazy(() => import('@/marketing/sections/StoryScroll').then((m) => ({ default: m.StoryScroll })))
const BeforeAfter = lazy(() => import('@/marketing/corretor/BeforeAfter').then((m) => ({ default: m.BeforeAfter })))
const SiteBuilder = lazy(() => import('@/marketing/corretor/SiteBuilder').then((m) => ({ default: m.SiteBuilder })))
const Diferenciais = lazy(() => import('@/marketing/corretor/Templates'))

/**
 * Perguntas que a página responde, em ordem: o que é → por que preciso → o que recebo → como funciona →
 * como ficaria para mim → por que a Impulsigo → quanto custa → como contratar → dúvidas → contato.
 */
const SECTIONS: PageSection[] = [
  { id: 'inicio', label: 'Início', group: 'Conhecer' },
  { id: 'por-que', label: 'Por que ter', group: 'Conhecer', menuOnly: true },
  { id: 'solucoes', label: 'Soluções', group: 'Conhecer' },
  { id: 'demonstracao', label: 'Demonstração', group: 'Experimentar' },
  { id: 'criar', label: 'Personalizar', group: 'Experimentar' },
  { id: 'diferenciais', label: 'Diferenciais', group: 'Experimentar', menuOnly: true },
  { id: 'planos', label: 'Planos', group: 'Decidir' },
  { id: 'como-contratar', label: 'Como contratar', group: 'Decidir', menuOnly: true },
  { id: 'duvidas', label: 'Dúvidas', group: 'Decidir' },
]

let viewed = false

/** Espaço reservado enquanto uma seção pesada carrega (evita "pulos" na página). */
function Slot({ minH, children }: { minH: string; children: ReactNode }) {
  return <Suspense fallback={<div aria-hidden="true" className="bg-ipg-paper" style={{ minHeight: minH }} />}>{children}</Suspense>
}

/** Página do produto Impulsigo Corretor (impulsigo.vercel.app/corretores). */
export default function ImpulsigoCorretor() {
  const { search } = useLocation()
  useImpulsigoMeta({
    title: 'Impulsigo Corretor · Você vende imóveis. Nós elevamos a sua imagem.',
    description:
      'Página profissional, vitrine de imóveis, funil de clientes e indicadores para corretores autônomos. Veja como seria o seu site, teste o painel e consulte os planos.',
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
    <ImpulsigoLayout tone="dark" sections={SECTIONS} cta={{ label: 'Quero contratar', section: 'contratar' }} bottomBar={rest ? <MobileCta /> : null}>
      <CorretorHero />
      {/* Espaço reservado enquanto o resto monta (o rodapé não sobe para a tela e depois desce). */}
      {!rest && <div aria-hidden="true" className="h-[150vh]" />}
      {rest && (
        <>
          <Pains />
          <Slot minH="900px">
            <BeforeAfter />
          </Slot>
          <Slot minH="1200px">
            <StoryScroll
              id="solucoes"
              heading={
                <Reveal>
                  <Kicker index="03">O que você recebe</Kicker>
                  <h2 className="mt-5 max-w-[20ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
                    Tudo o que um corretor precisa para aparecer e vender.
                  </h2>
                </Reveal>
              }
            />
          </Slot>
          <DemoSection />
          <Slot minH="1400px">
            <SiteBuilder />
          </Slot>
          <Slot minH="1200px">
            <Diferenciais />
          </Slot>
          <Plans />
          <HowItWorks />
          <Faq />
          <ContractForm foundersVisible={FOUNDERS_OFFER.enabled || foundersPreviewRequested(search)} />
        </>
      )}
    </ImpulsigoLayout>
  )
}
