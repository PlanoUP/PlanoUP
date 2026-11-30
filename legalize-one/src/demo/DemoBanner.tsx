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
    // Celular: uma linha só e rola junto com a página (não ocupa a tela o tempo todo).
    <div role="note" className="relative z-[60] bg-gold-400 text-navy-950 sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-[1280px] items-center gap-x-3 px-3 text-[13px] sm:px-6">
        <p className="min-w-0 truncate py-2 font-semibold">
          <span className="mr-2 rounded bg-navy-950 px-1.5 py-0.5 text-[11px] font-bold tracking-[0.08em] text-gold-400">DEMO</span>
          <span className="sm:hidden">Dados fictícios</span>
          <span className="hidden sm:inline">Impulsigo Corretor · dados fictícios, nada é salvo</span>
        </p>
        <nav className="ml-auto flex shrink-0 items-center font-semibold">
          {onPanel ? (
            <a href={`/corretor/${DEMO_BROKER_SLUG}`} className="inline-flex min-h-11 items-center gap-1 px-2 underline-offset-2 hover:underline">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span className="sm:hidden">Site</span>
              <span className="hidden sm:inline">Ver o site do corretor</span>
            </a>
          ) : (
            <a href="/dashboard" className="inline-flex min-h-11 items-center gap-1 px-2 underline-offset-2 hover:underline">
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              <span className="sm:hidden">Painel</span>
              <span className="hidden sm:inline">Ver o painel do corretor</span>
            </a>
          )}
          <button type="button" onClick={exitDemo} className="inline-flex min-h-11 items-center gap-1 px-2 underline-offset-2 hover:underline">
            <LogOut className="size-3.5" aria-hidden="true" />
            Sair
          </button>
        </nav>
      </div>
    </div>
  )
}
