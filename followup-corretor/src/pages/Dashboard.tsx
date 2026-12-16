import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useNow, useStore } from '../app/store.tsx'
import { Loading } from '../components/ui.tsx'
import { brlShort, STAGES, todayQueue } from '../lib/followup.ts'

export function Dashboard() {
  const { leads, properties, repo, base } = useStore()
  const now = useNow()
  const [stats, setStats] = useState<{ total: number; answered: number } | null>(null)
  useEffect(() => {
    repo
      .outcomeStats(30)
      .then(setStats)
      .catch(() => setStats({ total: 0, answered: 0 }))
  }, [repo, leads])

  const data = useMemo(() => {
    if (!leads || !properties) return null
    const queue = todayQueue(leads, now)
    const byStage = STAGES.map((s) => ({ ...s, n: leads.filter((l) => l.stage === s.id).length }))
    const open = leads.filter((l) => l.stage === 'proposta' || l.stage === 'negociacao')
    return {
      today: queue.length,
      late: queue.filter((q) => q.bucket === 'atrasado').length,
      byStage,
      max: Math.max(1, ...byStage.map((s) => s.n)),
      openValue: open.reduce((s, l) => s + (l.value ?? 0), 0),
      openCount: open.length,
      closed: leads.filter((l) => l.stage === 'fechado').length,
      activeProps: properties.filter((p) => p.state !== 'vendido').length,
      reservedProps: properties.filter((p) => p.state === 'reservado').length,
    }
  }, [leads, properties, now])

  if (!data) return <Loading />
  const rate = stats && stats.total ? Math.round((stats.answered / stats.total) * 100) : null

  return (
    <div className="page">
      <header className="page-head">
        <h1>Painel</h1>
      </header>
      <div className="stats">
        <Link to={base} className="stat">
          <span className="stat-n">{data.today}</span>
          <span className="stat-l">para chamar hoje</span>
          {data.late > 0 && <span className="stat-x is-late">{data.late} atrasados</span>}
        </Link>
        <div className="stat">
          <span className="stat-n">{rate == null ? '–' : `${rate}%`}</span>
          <span className="stat-l">taxa de resposta</span>
          <span className="stat-x">{stats?.total ? `${stats.answered} de ${stats.total} conversas em 30 dias` : 'Registre o resultado das conversas para ver'}</span>
        </div>
        <Link to={`${base}/imoveis`} className="stat">
          <span className="stat-n">{data.activeProps}</span>
          <span className="stat-l">imóveis ativos</span>
          {data.reservedProps > 0 && <span className="stat-x">{data.reservedProps} reservados</span>}
        </Link>
        <div className="stat">
          <span className="stat-n">{data.openValue ? brlShort(data.openValue) : data.openCount}</span>
          <span className="stat-l">{data.openValue ? 'em proposta e negociação' : 'contatos em proposta e negociação'}</span>
          <span className="stat-x">{data.closed === 1 ? '1 negócio fechado' : `${data.closed} negócios fechados`}</span>
        </div>
      </div>
      <section className="card" aria-labelledby="etapas">
        <h2 id="etapas" className="card-title">
          Contatos por etapa
        </h2>
        <ul className="bars">
          {data.byStage.map((s) => (
            <li key={s.id}>
              <Link to={`${base}/funil`} className="bar-row">
                <span className="bar-label">{s.label}</span>
                <span className="bar-track">
                  <span className={`bar-fill bar-${s.id}`} style={{ width: `${(s.n / data.max) * 100}%` }} />
                </span>
                <span className="bar-n">{s.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
