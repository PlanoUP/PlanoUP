import { ExternalLink, LayoutDashboard, LogOut } from 'lucide-react'
import { DEMO_BROKER_SLUG, exitDemo, isDemoMode } from './mode'

/**
 * Faixa fixa no topo de todas as telas enquanto a demonstração estiver ligada:
 * deixa claro que os dados são fictícios e permite alternar entre o site e o painel.
 */
export function DemoBanner() {
  if (!isDemoMode()) return null
  const onPanel = window.location.pathname.startsWith('/dashboard')
  return (
    <div role="note" className="sticky top-0 z-[60] bg-gold-400 text-navy-950">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-[13px] sm:px-6">
        <p className="font-semibold">
          <span className="mr-2 rounded bg-navy-950 px-1.5 py-0.5 text-[11px] font-bold tracking-[0.08em] text-gold-400">DEMONSTRAÇÃO</span>
          Impulsigo Corretor · dados fictícios, nada é salvo
        </p>
        <nav className="ml-auto flex items-center gap-4 font-semibold">
          {onPanel ? (
            <a href={`/corretor/${DEMO_BROKER_SLUG}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Ver o site do corretor
            </a>
          ) : (
            <a href="/dashboard" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              Ver o painel do corretor
            </a>
          )}
          <button type="button" onClick={exitDemo} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
            <LogOut className="size-3.5" aria-hidden="true" />
            Sair
          </button>
        </nav>
      </div>
    </div>
  )
}
