import { CalendarCheck, ChartColumn, Columns3, Globe, House, Menu, MessageSquareText } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import { useStore } from './store.tsx'
import { Tour } from './Tour.tsx'

const NAV = [
  { to: '', label: 'Hoje', icon: CalendarCheck, end: true },
  { to: 'funil', label: 'Funil', icon: Columns3 },
  { to: 'imoveis', label: 'Imóveis', icon: House },
  { to: 'scripts', label: 'Scripts', icon: MessageSquareText },
  { to: 'painel', label: 'Painel', icon: ChartColumn, desktopOnly: true },
  { to: 'site', label: 'Meu site', icon: Globe, desktopOnly: true },
  { to: 'mais', label: 'Mais', icon: Menu },
]

export function Shell() {
  const { base, repo, toasts, error, reload, pro } = useStore()
  const { pathname } = useLocation()
  const link = (to: string) => (to ? `${base}/${to}` : base)
  return (
    <div className={`shell${repo.demo ? ' is-demo' : ''}`}>
      {repo.demo && (
        <div className="demo-bar">
          <span>Demonstração com dados fictícios</span>
          <a href="/#planos">Quero o meu</a>
        </div>
      )}
      <aside className="side" aria-label="Menu">
        <Brand />
        <span className={`plan-badge${pro ? ' is-pro' : ''}`}>{pro ? 'Plano Pro' : 'Plano Essencial'}</span>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={link(n.to)} end={n.end} className="side-link">
              <n.icon size={20} aria-hidden="true" />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main" key={pathname.split('/')[2] ?? 'hoje'}>
        {error && (
          <div className="notice notice-error" role="alert">
            {error}{' '}
            <button type="button" className="link" onClick={() => void reload()}>
              Tentar de novo
            </button>
          </div>
        )}
        <Outlet />
      </main>
      <nav className="tabs" aria-label="Menu">
        {NAV.filter((n) => !n.desktopOnly).map((n) => (
          <NavLink key={n.to} to={link(n.to)} end={n.end} className="tab">
            <n.icon size={22} aria-hidden="true" />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            {t.text}
          </div>
        ))}
      </div>
      <Tour />
    </div>
  )
}
