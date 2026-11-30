import { ChevronsLeftRight, FileSpreadsheet, Image as ImageIcon, MessageCircle, UserRound } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { track } from '@/lib/analytics'
import { useElementWidth } from '../hooks'
import { Kicker, LazyMount, Reveal, ScaledScreen } from '../primitives'
import { SiteScreen } from '../screens/screens'

/** "Antes": a presença improvisada de muitos corretores (genérica, sem marca, tudo solto). */
function BeforeScreen() {
  const bubbles = ['Oi, ainda tem aquela casa?', 'Me manda mais fotos?', 'Qual o valor do condomínio?', 'Era o de 3 quartos?']
  return (
    <div className="@container min-h-full bg-[#e9e6e1] font-sans text-[#2b2b2b]">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6 p-6 @min-[40rem]:flex-row @min-[40rem]:p-12">
        <div className="flex-1 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-14 items-center justify-center rounded-full bg-[#d6d3ce]">
              <UserRound className="size-7 text-[#8d8a85]" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[17px] font-semibold">corretor.imoveis2019</span>
              <span className="block text-[13px] text-[#8d8a85]">Link na bio · imóveis à venda</span>
            </span>
          </div>
          <div className="mt-5 space-y-2">
            {['Casas', 'Apartamentos', 'Terrenos', 'Fale comigo'].map((t) => (
              <span key={t} className="block rounded-lg border border-[#d6d3ce] py-3 text-center text-[14px]">
                {t}
              </span>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-1.5">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="flex aspect-square items-center justify-center rounded bg-[#d6d3ce]">
                <ImageIcon className="size-5 text-[#a9a6a0]" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>
        <div className="flex-1 space-y-3">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-[#8d8a85]">
            <MessageCircle className="size-4" aria-hidden="true" /> 27 conversas não lidas
          </p>
          {bubbles.map((b, i) => (
            <p key={b} className="w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-[14px] shadow-sm" style={{ marginLeft: `${(i % 2) * 18}px` }}>
              {b}
            </p>
          ))}
          <p className="flex items-center gap-2 rounded-xl bg-white/70 px-4 py-3 text-[13px] text-[#6d6a65]">
            <FileSpreadsheet className="size-4" aria-hidden="true" /> clientes_FINAL_v3 (2).xlsx
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * Comparador antes/depois: arraste a divisória (ou use as setas do teclado).
 * Comparação de apresentação — não promete resultado financeiro.
 */
export function BeforeAfter() {
  const [frameRef, frameWidth] = useElementWidth<HTMLDivElement>()
  const [pos, setPos] = useState(50)
  const dragging = useRef(false)
  const used = useRef(false)
  const mobile = frameWidth > 0 && frameWidth < 640
  const virtual = mobile ? 390 : 1280

  const markUsed = () => {
    if (used.current) return
    used.current = true
    track('before_after_used')
  }
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)))
    markUsed()
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 4
    const next = { ArrowLeft: pos - step, ArrowRight: pos + step, Home: 0, End: 100 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    setPos(Math.min(100, Math.max(0, next)))
    markUsed()
  }

  return (
    <section className="bg-ipg-paper py-16 sm:py-24 lg:py-32" aria-labelledby="antes-depois-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker>Na prática</Kicker>
            <h2 id="antes-depois-titulo" className="mt-5 max-w-[18ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
              A mesma pessoa, com outra apresentação.
            </h2>
          </div>
          <p className="max-w-[26rem] text-[16px] leading-relaxed text-ipg-mute">
            Arraste a divisória para comparar. A forma como você se apresenta faz a diferença, mas os resultados dependem do seu trabalho e do mercado em que atua.
          </p>
        </Reveal>

        <Reveal className="mt-12">
          <div
            ref={frameRef}
            className="relative mx-auto touch-pan-y overflow-hidden rounded-[28px] bg-white shadow-[0_40px_80px_-40px_rgb(11_31_77/0.45)] ring-1 ring-ipg-navy/10 select-none"
            style={{ aspectRatio: mobile ? '390 / 760' : '16 / 9', maxWidth: mobile ? 420 : undefined }}
            onPointerDown={(e) => {
              dragging.current = true
              e.currentTarget.setPointerCapture(e.pointerId)
              fromPointer(e)
            }}
            onPointerMove={(e) => dragging.current && fromPointer(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <LazyMount className="absolute inset-0">
              <div className="absolute inset-0">
                <ScaledScreen width={virtual}>
                  <SiteScreen showProperties={mobile ? 2 : 3} />
                </ScaledScreen>
              </div>
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
                <ScaledScreen width={virtual}>
                  <BeforeScreen />
                </ScaledScreen>
              </div>
            </LazyMount>
            <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-black/60 px-3 py-1 text-[12px] font-semibold text-white">Antes</span>
            <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-ipg-blue px-3 py-1 text-[12px] font-semibold text-white">Com a Impulsigo</span>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08)]" style={{ left: `${pos}%` }} />
            <div
              role="slider"
              tabIndex={0}
              aria-label="Comparar antes e depois"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pos)}
              aria-valuetext={`${Math.round(pos)}% do antes visível`}
              onKeyDown={onKey}
              className="absolute top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-ipg-navy shadow-[0_10px_30px_-8px_rgb(0_0_0/0.45)] ring-1 ring-ipg-navy/10 outline-offset-4 focus-visible:outline-2 focus-visible:outline-ipg-blue"
              style={{ left: `${pos}%` }}
            >
              <ChevronsLeftRight className="size-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-center text-[12.5px] text-ipg-mute">Exemplo ilustrativo com personagem demonstrativo.</p>
        </Reveal>
      </div>
    </section>
  )
}
