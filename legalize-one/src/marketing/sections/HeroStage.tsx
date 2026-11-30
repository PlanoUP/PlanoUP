import { BellRing, TrendingUp } from 'lucide-react'
import type { CSSProperties } from 'react'
import { cn } from '@/utils/cn'
import { demoDaily } from '../demoData'
import { useInView } from '../hooks'
import { Laptop, Phone, ScaledScreen } from '../primitives'
import { OverviewScreen, SiteScreen } from '../screens/screens'

const d = (ms: number) => ({ '--ipg-delay': `${ms}ms` }) as CSSProperties

/**
 * Palco do hero: notebook com o painel real, celular com o site real do corretor,
 * notificação de contato e indicador — camadas em perspectiva que entram em sequência.
 */
export function HeroStage({ className }: { className?: string }) {
  const bars = demoDaily(14)
  const max = Math.max(...bars.map((b) => b.visitors))
  const [barsRef, barsShown] = useInView<HTMLDivElement>({ threshold: 0.1, rootMargin: '0px' })
  return (
    <div data-stage className={cn('relative mx-auto w-full max-w-[1100px] [perspective:2200px]', className)}>
      {/* Luz de fundo: uma fonte só, atrás dos aparelhos */}
      <div aria-hidden="true" className="absolute inset-x-[8%] -top-[10%] bottom-[10%] rounded-[50%] bg-ipg-blue/35 blur-[90px]" />

      <div className="ipg-rise relative [transform-style:preserve-3d]" style={d(250)}>
        <div className="mx-auto w-[86%] [transform:rotateX(10deg)] sm:w-[78%]">
          <Laptop label="Painel do corretor no notebook">
            <ScaledScreen width={1280}>
              <OverviewScreen />
            </ScaledScreen>
          </Laptop>
        </div>
      </div>

      <div className="ipg-rise absolute right-[1%] bottom-[-6%] w-[25%] min-w-[118px] sm:right-[4%] sm:w-[19%]" style={d(550)}>
        <div className="ipg-float" style={d(900)}>
          <Phone label="Site do corretor no celular">
            <ScaledScreen width={390}>
              <SiteScreen showProperties={2} />
            </ScaledScreen>
          </Phone>
        </div>
      </div>

      {/* Notificação de contato */}
      <div className="ipg-rise absolute top-[14%] left-[0%] w-[44%] max-w-[300px] sm:left-[2%] sm:w-[30%]" style={d(900)}>
        <div className="ipg-float rounded-2xl bg-white/95 p-3 shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/60 backdrop-blur sm:p-4" style={d(1400)}>
          <p className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.12em] text-ipg-blue uppercase sm:text-[11px]">
            <span className="ipg-pulse flex size-5 items-center justify-center rounded-full bg-ipg-sky/20">
              <BellRing className="size-3 text-ipg-blue" aria-hidden="true" />
            </span>
            Novo contato
          </p>
          <p className="mt-1.5 text-[12px] font-bold text-ipg-navy sm:text-[14.5px]">Carla quer visitar a casa em condomínio</p>
          <p className="mt-0.5 text-[11px] text-ipg-mute sm:text-[12.5px]">Veio pelo Instagram · há 2 min</p>
        </div>
      </div>

      {/* Indicador */}
      <div className="ipg-rise absolute bottom-[12%] left-[3%] hidden w-[22%] max-w-[230px] sm:block" style={d(1150)}>
        <div className="ipg-float rounded-2xl bg-ipg-night/90 p-4 text-white shadow-[0_30px_60px_-24px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur" style={d(300)}>
          <p className="flex items-center justify-between text-[11px] text-white/60">
            Visitantes · 14 dias
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
              <TrendingUp className="size-3" aria-hidden="true" /> 18%
            </span>
          </p>
          <div ref={barsRef} className="mt-3 flex h-12 items-end gap-[3px]" data-shown={barsShown}>
            {bars.map((b, i) => (
              <span
                key={b.day}
                className="ipg-bar flex-1 rounded-t-[3px] bg-gradient-to-t from-ipg-blue to-ipg-sky"
                style={{ height: `${(b.visitors / max) * 100}%`, ...d(1300 + i * 40) }}
              />
            ))}
          </div>
          <p className="mt-2 text-[10px] text-white/60">Dados ilustrativos</p>
        </div>
      </div>
    </div>
  )
}
