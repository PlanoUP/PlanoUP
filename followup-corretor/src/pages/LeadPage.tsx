import { ArrowLeft, MessageCircle, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Compose } from '../app/Compose.tsx'
import { useNow, useStore } from '../app/store.tsx'
import { Field, Loading, Pills } from '../components/ui.tsx'
import type { HistoryItem, Lead, LeadInput } from '../data/types.ts'
import {
  brl,
  dateInputToIso,
  formatPhone,
  isoToDateInput,
  normalizePhone,
  OUTCOME_LABEL,
  parseMoney,
  relativeDay,
  STAGE_LABEL,
  STAGES,
  TEMPERATURES,
} from '../lib/followup.ts'

export const SOURCES = ['Instagram', 'Facebook', 'WhatsApp', 'Indicação', 'Portal de anúncios', 'Placa no imóvel', 'Site', 'Plantão', 'Outro']

const EMPTY: LeadInput = { name: '', phone: null, source: null, stage: 'novo', temperature: null, value: null, notes: null, nextAt: null }

export function LeadPage() {
  const { id } = useParams()
  const { leads } = useStore()
  if (id && !leads) return <Loading />
  const lead = id ? leads?.find((l) => l.id === id) : undefined
  if (id && !lead)
    return (
      <div className="page">
        <p className="notice">Contato não encontrado. Ele pode ter sido apagado.</p>
      </div>
    )
  return <LeadEditor key={lead?.id ?? 'novo'} lead={lead ?? null} />
}

function LeadEditor({ lead }: { lead: Lead | null }) {
  const { repo, base, run, reload, properties, interests } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState<LeadInput>(() => (lead ? { ...lead } : { ...EMPTY, nextAt: new Date().toISOString() }))
  const [phoneText, setPhoneText] = useState(formatPhone(lead?.phone ?? null))
  const [valueText, setValueText] = useState(lead?.value ? lead.value.toLocaleString('pt-BR') : '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [compose, setCompose] = useState<'message' | 'result' | null>(null)
  const set = <K extends keyof LeadInput>(k: K, v: LeadInput[K]) => setForm((f) => ({ ...f, [k]: v }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.name.trim().length < 2) errs.name = 'Informe o nome.'
    const phone = phoneText.trim() ? normalizePhone(phoneText) : null
    if (phoneText.trim() && !phone) errs.phone = 'Use DDD e número. Ex.: (84) 99999-0000'
    const value = valueText.trim() ? parseMoney(valueText) : null
    if (valueText.trim() && value == null) errs.value = 'Valor inválido. Ex.: 250.000'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    const input = { ...form, phone, value }
    let createdId: string | null = null
    const ok = await run(async () => {
      if (lead) await repo.updateLead(lead.id, input)
      else createdId = (await repo.createLead(input)).id
      await reload(['leads'])
    }, lead ? 'Alterações salvas.' : 'Contato cadastrado.')
    setSaving(false)
    if (ok && createdId) navigate(`${base}/contatos/${createdId}`, { replace: true })
  }

  async function remove() {
    if (!lead || !window.confirm(`Apagar ${lead.name}? O histórico dele também será apagado.`)) return
    const ok = await run(async () => {
      await repo.deleteLead(lead.id)
      await reload(['leads', 'interests'])
    }, 'Contato apagado.')
    if (ok) navigate(base, { replace: true })
  }

  const mine = new Set(interests.filter((i) => i.leadId === lead?.id).map((i) => i.propertyId))
  const toggle = (propertyId: string, on: boolean) =>
    lead &&
    void run(async () => {
      await repo.setInterest(lead.id, propertyId, on)
      await reload(['interests'])
    })

  return (
    <div className="page page-narrow">
      <Link className="back" to={base}>
        <ArrowLeft size={18} aria-hidden="true" /> Voltar
      </Link>
      <header className="page-head">
        <h1>{lead ? lead.name : 'Novo contato'}</h1>
        {lead && (
          <div className="head-actions">
            <button type="button" className="btn btn-wa" onClick={() => setCompose('message')}>
              <MessageCircle size={19} aria-hidden="true" /> WhatsApp
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setCompose('result')}>
              Registrar conversa
            </button>
          </div>
        )}
      </header>

      <form className="card form-grid" onSubmit={(e) => void submit(e)} noValidate>
        <Field label="Nome" error={errors.name} full>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={120} autoComplete="off" required />
        </Field>
        <Field label="WhatsApp" error={errors.phone} hint="Com DDD.">
          <input value={phoneText} onChange={(e) => setPhoneText(e.target.value)} inputMode="tel" placeholder="(84) 99999-0000" autoComplete="off" />
        </Field>
        <Field label="Origem" hint="De onde veio o contato.">
          <input value={form.source ?? ''} onChange={(e) => set('source', e.target.value || null)} list="sources" maxLength={60} placeholder="Instagram, indicação…" />
          <datalist id="sources">
            {SOURCES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Etapa">
          <select value={form.stage} onChange={(e) => set('stage', e.target.value as LeadInput['stage'])}>
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Próximo contato" hint="Quando ele deve aparecer no Hoje.">
          <input type="date" value={isoToDateInput(form.nextAt)} onChange={(e) => set('nextAt', e.target.value ? dateInputToIso(e.target.value) : null)} />
        </Field>
        <div className="field field-full">
          <span className="field-label">Temperatura</span>
          <Pills options={TEMPERATURES} value={form.temperature} onChange={(v) => set('temperature', v)} label="Temperatura" allowEmpty />
        </div>
        <Field label="Valor potencial (R$)" error={errors.value} hint="Quanto o negócio pode render ou o valor do imóvel.">
          <input value={valueText} onChange={(e) => setValueText(e.target.value)} inputMode="decimal" placeholder="250.000" />
        </Field>
        <Field label="Observações" full>
          <textarea rows={3} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value || null)} maxLength={1000} placeholder="O que procura, renda, prazo, dúvidas…" />
        </Field>
        <div className="form-actions field-full">
          <button className="btn" disabled={saving}>
            {saving ? 'Salvando…' : lead ? 'Salvar alterações' : 'Cadastrar contato'}
          </button>
          {lead && (
            <button type="button" className="btn btn-danger-quiet" onClick={() => void remove()}>
              <Trash2 size={17} aria-hidden="true" /> Apagar
            </button>
          )}
        </div>
      </form>

      {lead && (
        <>
          <section className="card" aria-labelledby="interesse">
            <h2 id="interesse" className="card-title">
              Imóveis de interesse
            </h2>
            {!properties ? (
              <Loading />
            ) : properties.length === 0 ? (
              <p className="muted">
                Nenhum imóvel cadastrado ainda.{' '}
                <Link to={`${base}/imoveis/novo`} className="link">
                  Cadastrar imóvel
                </Link>
              </p>
            ) : (
              <ul className="check-list">
                {properties.map((p) => (
                  <li key={p.id}>
                    <label>
                      <input type="checkbox" checked={mine.has(p.id)} onChange={(e) => toggle(p.id, e.target.checked)} />
                      <span>
                        {p.title}
                        <small>
                          {[p.neighborhood, p.city].filter(Boolean).join(', ')}
                          {p.price ? ` · ${brl(p.price)}` : ''}
                          {p.state !== 'disponivel' ? ` · ${p.state === 'reservado' ? 'Reservado' : 'Vendido'}` : ''}
                        </small>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <History lead={lead} />
        </>
      )}
      {lead && compose && <Compose lead={lead} start={compose} onClose={() => setCompose(null)} />}
    </div>
  )
}

function History({ lead }: { lead: Lead }) {
  const { repo, run, leads } = useStore()
  const now = useNow()
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  const [note, setNote] = useState('')
  const stamp = leads?.find((l) => l.id === lead.id)?.lastContactAt ?? ''

  useEffect(() => {
    let alive = true
    repo
      .history(lead.id)
      .then((h) => alive && setItems(h))
      .catch(() => alive && setItems([]))
    return () => {
      alive = false
    }
  }, [repo, lead.id, stamp, lead.stage])

  async function add(e: FormEvent) {
    e.preventDefault()
    const text = note.trim()
    if (!text) return
    // Aparece na hora; se não salvar, sai da lista e o aviso explica.
    const temp: HistoryItem = { id: `tmp-${Date.now()}`, at: new Date().toISOString(), kind: 'note', text }
    setItems((list) => [temp, ...(list ?? [])])
    setNote('')
    const ok = await run(() => repo.addNote(lead.id, text), 'Anotação salva no histórico.')
    if (!ok) {
      setNote(text)
      setItems((list) => (list ?? []).filter((h) => h.id !== temp.id))
      return
    }
    setItems(await repo.history(lead.id))
  }

  const shown = items ? timeline(items) : null
  const label = (h: HistoryItem & { to?: string }) =>
    h.kind === 'created'
      ? 'Contato cadastrado'
      : h.kind === 'stage'
        ? `Mudou para ${STAGE_LABEL[h.stage!]}`
        : h.kind === 'note'
          ? 'Anotação'
          : `${h.outcome ? OUTCOME_LABEL[h.outcome] : 'Conversa registrada'}${h.to ? ` · foi para ${h.to}` : ''}`

  return (
    <section className="card" aria-labelledby="historico">
      <h2 id="historico" className="card-title">
        Histórico
      </h2>
      <form className="note-form" onSubmit={(e) => void add(e)}>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="Escreva uma anotação…" aria-label="Nova anotação" />
        <button className="btn btn-small" disabled={!note.trim()}>
          Anotar
        </button>
      </form>
      {!shown ? (
        <Loading />
      ) : (
        <ol className="timeline" aria-label="Histórico, do mais recente para o mais antigo">
          {shown.map((h) => (
            <li key={h.id} className={`tl tl-${h.kind}${h.outcome ? ` tl-${h.outcome}` : ''}`}>
              <span className="tl-what">{label(h)}</span>
              {h.text && <span className="tl-text">{h.text}</span>}
              <time className="tl-when" dateTime={h.at}>
                {new Date(h.at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às{' '}
                {new Date(h.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {relativeDay(h.at, now)}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/**
 * Mais recente primeiro. A mudança de etapa causada por um resultado (mesmo instante) vira detalhe
 * do próprio resultado, em vez de um item separado que parece fora de ordem.
 */
function timeline(items: HistoryItem[]): (HistoryItem & { to?: string })[] {
  const sorted = [...items].sort((a, b) => b.at.localeCompare(a.at))
  const merged = new Map<string, string>()
  const used = new Set<string>()
  for (const c of sorted.filter((x) => x.kind === 'contact')) {
    const t = new Date(c.at).getTime()
    const stage = sorted.find((x) => x.kind === 'stage' && !used.has(x.id) && Math.abs(new Date(x.at).getTime() - t) < 3000)
    if (stage) {
      used.add(stage.id)
      merged.set(c.id, STAGE_LABEL[stage.stage!])
    }
  }
  return sorted.filter((h) => !used.has(h.id)).map((h) => (merged.has(h.id) ? { ...h, to: merged.get(h.id) } : h))
}
