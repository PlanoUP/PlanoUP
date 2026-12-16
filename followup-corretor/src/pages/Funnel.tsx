import { Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router'
import { useNow, useStore } from '../app/store.tsx'
import { Empty, Loading, Pills } from '../components/ui.tsx'
import type { Lead, Stage, Temperature } from '../data/types.ts'
import { brl, relativeDay, STAGES, TEMPERATURES } from '../lib/followup.ts'

export function Funnel() {
  const { leads, repo, run, reload, base } = useStore()
  const now = useNow()
  const [q, setQ] = useState('')
  const [temp, setTemp] = useState<Temperature | null>(null)
  const [source, setSource] = useState('')
  const [over, setOver] = useState<Stage | null>(null)
  const [active, setActive] = useState<Stage>('novo')
  // Abre na primeira etapa que tem gente (no celular aparece uma etapa por vez).
  const picked = useRef(false)
  useEffect(() => {
    if (picked.current || !leads?.length) return
    picked.current = true
    const first = STAGES.find((st) => leads.some((l) => l.stage === st.id))
    if (first) setActive(first.id)
  }, [leads])

  const sources = useMemo(() => [...new Set((leads ?? []).map((l) => l.source).filter((s): s is string => Boolean(s)))].sort(), [leads])
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    const digits = term.replace(/\D/g, '')
    return (leads ?? []).filter(
      (l) =>
        (!term || l.name.toLowerCase().includes(term) || (digits.length >= 3 && (l.phone ?? '').includes(digits)) || (l.notes ?? '').toLowerCase().includes(term)) &&
        (!temp || l.temperature === temp) &&
        (!source || l.source === source),
    )
  }, [leads, q, temp, source])

  if (!leads) return <Loading />

  const move = (lead: Lead, stage: Stage) => {
    if (lead.stage === stage) return
    void run(async () => {
      await repo.updateLead(lead.id, { stage })
      await reload(['leads'])
    }, `${lead.name.split(' ')[0]} foi para ${STAGES.find((s) => s.id === stage)?.label}.`)
  }
  const onDrop = (e: DragEvent, stage: Stage) => {
    e.preventDefault()
    setOver(null)
    const lead = leads.find((l) => l.id === e.dataTransfer.getData('text/plain'))
    if (lead) move(lead, stage)
  }

  return (
    <div className="page page-wide">
      <header className="page-head">
        <h1>Funil</h1>
        <Link className="btn" to={`${base}/contatos/novo`}>
          <Plus size={18} aria-hidden="true" /> Novo contato
        </Link>
      </header>
      {leads.length === 0 ? (
        <Empty icon={<Search size={28} />} title="Seu funil está vazio">
          Cada contato que você cadastrar aparece aqui, na etapa em que está. Arraste ou use "Mover" para avançar.
        </Empty>
      ) : (
        <>
          <div className="filters">
            <label className="search">
              <Search size={18} aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nome, telefone ou anotação" aria-label="Buscar contato" type="search" />
            </label>
            <Pills options={TEMPERATURES} value={temp} onChange={setTemp} label="Filtrar por temperatura" allowEmpty />
            {sources.length > 0 && (
              <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filtrar por origem" className="select-inline">
                <option value="">Todas as origens</option>
                {sources.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
          <div className="stage-tabs" role="tablist" aria-label="Etapa">
            {STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={active === st.id}
                className={`chip${active === st.id ? ' is-on' : ''}`}
                onClick={() => setActive(st.id)}
              >
                {st.label} <span>{filtered.filter((l) => l.stage === st.id).length}</span>
              </button>
            ))}
          </div>
          <p className="board-hint">Arraste o cartão para outra coluna ou use "Mover".</p>
          <div className="board" role="list" aria-label="Etapas do funil">
            {STAGES.map((stage) => {
              const items = filtered.filter((l) => l.stage === stage.id)
              const total = items.reduce((s, l) => s + (l.value ?? 0), 0)
              return (
                <section
                  key={stage.id}
                  role="listitem"
                  className={`col col-${stage.id}${over === stage.id ? ' is-over' : ''}${active === stage.id ? ' is-active' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setOver(stage.id)
                  }}
                  onDragLeave={() => setOver((o) => (o === stage.id ? null : o))}
                  onDrop={(e) => onDrop(e, stage.id)}
                  aria-label={`${stage.label}: ${items.length}`}
                >
                  <header className="col-head">
                    <h2>{stage.label}</h2>
                    <span className="col-count">{items.length}</span>
                    {total > 0 && <span className="col-total">{brl(total)}</span>}
                  </header>
                  <ul className="col-list">
                    {items.length === 0 && <li className="col-empty">{stage.hint}</li>}
                    {items.map((l) => (
                      <li key={l.id} className="deal" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}>
                        <Link to={`${base}/contatos/${l.id}`} className="deal-name">
                          {l.name}
                        </Link>
                        <span className="deal-meta">
                          {l.temperature && <span className={`temp temp-${l.temperature}`}>{TEMPERATURES.find((t) => t.id === l.temperature)?.label}</span>}
                          {l.value ? <span>{brl(l.value)}</span> : null}
                          {l.source && <span>{l.source}</span>}
                        </span>
                        {l.nextAt && l.stage !== 'fechado' && (
                          <span className={`deal-next${new Date(l.nextAt) < now ? ' is-late' : ''}`}>Retorno {relativeDay(l.nextAt, now)}</span>
                        )}
                        <select className="deal-move" value={l.stage} onChange={(e) => move(l, e.target.value as Stage)} aria-label={`Mover ${l.name} para outra etapa`}>
                          {STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.id === l.stage ? `Mover (${s.label})` : s.label}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
