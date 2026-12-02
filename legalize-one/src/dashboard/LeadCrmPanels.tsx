import { CalendarPlus, Check, CircleDot, Copy, HandCoins, Tag } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { useAsyncData } from '@/hooks/useAsyncData'
import { cn } from '@/utils/cn'
import {
  INTEREST_LABELS,
  LOST_REASONS,
  compactBRL,
  daysSince,
  parseTags,
  stageSince,
  suggestedMessages,
  type CrmFields,
  type Interest,
} from './crm'
import {
  createProposal,
  getCrmFields,
  listLeadEvents,
  listLeadTasks,
  listProposals,
  registerContact,
  setProposalStatus,
  updateCrmFields,
  type CrmPatch,
  type LeadEvent,
  type Proposal,
} from './crmApi'
import { Field, inputClass, Section } from './FormParts'
import { LEAD_STATUS_LABELS, formatWhen, whatsappNumber, type Lead, type LeadStatus } from './leadsApi'
import { TASK_KIND_LABELS, completeTask, createTask, type TaskKind } from './tasksApi'

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const toNumber = (s: string) => {
  const n = Number(s.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, ''))
  return s.trim() && Number.isFinite(n) ? n : null
}

type Notify = (tone: 'ok' | 'error', text: string) => void

/** Negócio: valor, interesse, faixa de investimento, preferências, etiquetas e motivo de perda. */
export function DealSection({ tenantId, lead, notify }: { tenantId: string; lead: Lead; notify: Notify }) {
  const [version, setVersion] = useState(0)
  const { data } = useAsyncData(() => getCrmFields(lead.id), `crm:${lead.id}:${version}:${lead.status}`)
  if (!data) return null
  return <DealForm key={`${lead.id}:${version}:${lead.status}`} tenantId={tenantId} lead={lead} fields={data} notify={notify} onSaved={() => setVersion((v) => v + 1)} />
}

function DealForm({ tenantId, lead, fields, notify, onSaved }: { tenantId: string; lead: Lead; fields: CrmFields; notify: Notify; onSaved: () => void }) {
  const [form, setForm] = useState({
    deal: fields.deal_value?.toString() ?? '',
    min: fields.budget_min?.toString() ?? '',
    max: fields.budget_max?.toString() ?? '',
    interest: fields.interest ?? '',
    prefs: fields.preferences ?? '',
    tags: (fields.tags ?? []).join(', '),
    lost: fields.lost_reason ?? '',
  })
  const [busy, setBusy] = useState(false)
  const since = daysSince(stageSince({ ...lead, ...fields } as never))

  async function save(e: FormEvent) {
    e.preventDefault()
    const patch: CrmPatch = {
      deal_value: toNumber(form.deal),
      budget_min: toNumber(form.min),
      budget_max: toNumber(form.max),
      interest: (form.interest || null) as Interest | null,
      preferences: form.prefs.trim() || null,
      tags: parseTags(form.tags),
      ...(lead.status === 'lost' ? { lost_reason: form.lost || null } : {}),
    }
    setBusy(true)
    try {
      await updateCrmFields(tenantId, lead.id, patch)
      notify('ok', 'Negócio atualizado.')
      onSaved()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title="Negócio" description={since !== null ? `Na etapa "${LEAD_STATUS_LABELS[lead.status]}" há ${since === 0 ? 'menos de 1 dia' : `${since} dia${since > 1 ? 's' : ''}`}.` : undefined}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {lead.status === 'lost' && (
          <Field label="Motivo da perda" className="sm:col-span-2">
            <select value={form.lost} onChange={(e) => setForm({ ...form, lost: e.target.value })} className={inputClass}>
              <option value="">Selecione</option>
              {[...LOST_REASONS, ...(form.lost && !LOST_REASONS.includes(form.lost as never) ? [form.lost] : [])].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Valor do negócio (R$)" hint="Valor do imóvel ou da negociação.">
          <input value={form.deal} onChange={(e) => setForm({ ...form, deal: e.target.value })} inputMode="decimal" placeholder="450000" className={inputClass} />
        </Field>
        <Field label="Interesse">
          <select value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} className={inputClass}>
            <option value="">Não avaliado</option>
            {(Object.keys(INTEREST_LABELS) as Interest[]).map((k) => (
              <option key={k} value={k}>
                {INTEREST_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Investimento mínimo (R$)">
          <input value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} inputMode="decimal" className={inputClass} />
        </Field>
        <Field label="Investimento máximo (R$)">
          <input value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} inputMode="decimal" className={inputClass} />
        </Field>
        <Field label="Preferências" className="sm:col-span-2" hint="Região, quartos, tipo de imóvel, prazo…">
          <textarea value={form.prefs} onChange={(e) => setForm({ ...form, prefs: e.target.value })} maxLength={1000} rows={2} className={cn(inputClass, 'h-auto py-3')} />
        </Field>
        <Field label="Etiquetas" className="sm:col-span-2" hint="Separe por vírgula. Ex.: investidor, financiamento">
          <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className={inputClass} />
        </Field>
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" size="sm" disabled={busy}>
            Salvar negócio
          </Button>
        </div>
      </form>
      {(fields.tags ?? []).length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Etiquetas">
          {(fields.tags ?? []).map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[12.5px] font-semibold text-navy-800">
              <Tag className="size-3" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

/** Follow-up assistido: mensagem pronta para o WhatsApp do corretor e registro do contato feito. */
export function FollowUpSection({
  lead,
  from,
  property,
  notify,
  onRegistered,
}: {
  lead: Lead
  from: string
  property?: string | null
  notify: Notify
  onRegistered: () => void
}) {
  const firstName = (lead.name ?? '').trim().split(/\s+/)[0] ?? ''
  const messages = suggestedMessages({ firstName, from, property, status: lead.status })
  const [text, setText] = useState(messages[0])
  const [busy, setBusy] = useState(false)
  const wa = whatsappNumber(lead.phone)

  async function register(channel: 'whatsapp' | 'call' | 'other') {
    setBusy(true)
    try {
      await registerContact(lead.id, channel)
      notify('ok', 'Contato registrado no histórico.')
      onRegistered()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível registrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title="Acompanhamento" description="Mensagem sugerida para você revisar e enviar pelo seu WhatsApp. O sistema não envia nada sozinho.">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Sugestões de mensagem">
        {messages.map((m, i) => (
          <button
            key={m}
            type="button"
            onClick={() => setText(m)}
            className={cn('rounded-full border px-3 py-1.5 text-[13px] font-semibold', text === m ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-950/15 text-navy-800 hover:bg-sand')}
          >
            Sugestão {i + 1}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor={`msg-${lead.id}`}>
        Mensagem
      </label>
      <textarea id={`msg-${lead.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} className={cn(inputClass, 'h-auto py-3')} />
      <div className="mt-3 flex flex-wrap gap-2">
        {wa && (
          <a
            href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => void register('whatsapp')}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1f9d55] px-5 text-sm font-semibold text-white hover:bg-[#1a8a4a]"
          >
            <WhatsAppIcon className="size-4" />
            Abrir no WhatsApp
          </a>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => notify('ok', 'Mensagem copiada.'))
          }}
        >
          <Copy className="size-4" aria-hidden="true" />
          Copiar
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => void register('call')}>
          <Check className="size-4" aria-hidden="true" />
          Já falei com o cliente
        </Button>
      </div>
    </Section>
  )
}

const plusDays = (days: number, hour = 10) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

/** Agenda do contato: retornos e visitas ligados a ele. */
export function LeadAgendaSection({ tenantId, lead, notify }: { tenantId: string; lead: Lead; notify: Notify }) {
  const [version, setVersion] = useState(0)
  const { data: tasks } = useAsyncData(() => listLeadTasks(tenantId, lead.id), `tasks:${lead.id}:${version}`)
  const [kind, setKind] = useState<TaskKind>('follow_up')
  const [when, setWhen] = useState(() => plusDays(1).slice(0, 16))
  const [busy, setBusy] = useState(false)
  const name = lead.name ?? 'contato'

  async function add(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const title = kind === 'visit' ? `Visita com ${name}` : kind === 'call' ? `Ligar para ${name}` : `Retornar para ${name}`
      await createTask(tenantId, { title, kind, due_at: new Date(when).toISOString(), lead_id: lead.id, property_id: lead.property_id })
      notify('ok', kind === 'visit' ? 'Visita marcada na agenda.' : 'Lembrete criado.')
      setVersion((v) => v + 1)
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível criar o lembrete.')
    } finally {
      setBusy(false)
    }
  }

  async function done(id: string) {
    try {
      await completeTask(tenantId, id)
      setVersion((v) => v + 1)
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível concluir.')
    }
  }

  const [now] = useState(() => Date.now())
  const pending = (tasks ?? []).filter((t) => !t.done_at)
  return (
    <Section title="Agenda do contato">
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[150px_1fr_auto] sm:items-end">
        <Field label="Tipo">
          <select value={kind} onChange={(e) => setKind(e.target.value as TaskKind)} className={inputClass}>
            {(['follow_up', 'call', 'visit', 'task'] as TaskKind[]).map((k) => (
              <option key={k} value={k}>
                {TASK_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Quando">
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required className={inputClass} />
        </Field>
        <Button type="submit" disabled={busy} className="h-12">
          <CalendarPlus className="size-4" aria-hidden="true" />
          Agendar
        </Button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
        {[1, 3, 7].map((d) => (
          <button key={d} type="button" onClick={() => setWhen(plusDays(d).slice(0, 16))} className="rounded-full bg-sand px-3 py-1 font-semibold text-navy-800 hover:bg-navy-950/10">
            Em {d} dia{d > 1 ? 's' : ''}
          </button>
        ))}
      </div>
      {pending.length > 0 ? (
        <ul className="mt-4 divide-y divide-navy-950/10">
          {pending.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold text-navy-950">{t.title}</p>
                <p className={cn('text-[12.5px]', Date.parse(t.due_at) < now ? 'font-semibold text-red-700' : 'text-slate')}>
                  {TASK_KIND_LABELS[t.kind]} · {formatWhen(t.due_at)}
                  {Date.parse(t.due_at) < now ? ' · atrasado' : ''}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => void done(t.id)}>
                Concluir
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[14px] text-slate">Nenhum compromisso pendente com este contato.</p>
      )}
    </Section>
  )
}

const PROPOSAL_LABELS: Record<Proposal['status'], string> = {
  open: 'Em análise',
  accepted: 'Aceita',
  rejected: 'Recusada',
  withdrawn: 'Retirada',
}

export function ProposalsSection({ tenantId, lead, notify, onChange }: { tenantId: string; lead: Lead; notify: Notify; onChange: () => void }) {
  const [version, setVersion] = useState(0)
  const { data } = useAsyncData(() => listProposals(tenantId, lead.id), `proposals:${lead.id}:${version}`)
  const [amount, setAmount] = useState('')
  const [terms, setTerms] = useState('')
  const [busy, setBusy] = useState(false)

  async function add(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await createProposal(tenantId, { lead_id: lead.id, amount: toNumber(amount) ?? 0, property_id: lead.property_id, terms: terms.trim() || null })
      setAmount('')
      setTerms('')
      notify('ok', 'Proposta registrada. O contato foi para a etapa "Proposta".')
      setVersion((v) => v + 1)
      onChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível registrar.')
    } finally {
      setBusy(false)
    }
  }

  async function status(id: string, next: Proposal['status']) {
    try {
      await setProposalStatus(tenantId, id, next)
      setVersion((v) => v + 1)
      if (next === 'accepted') notify('ok', 'Proposta aceita: contato marcado como ganho.')
      onChange()
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Não foi possível atualizar.')
    }
  }

  return (
    <Section title="Propostas">
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <Field label="Valor (R$)">
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" required className={inputClass} />
        </Field>
        <Field label="Condições (opcional)">
          <input value={terms} onChange={(e) => setTerms(e.target.value)} maxLength={1000} placeholder="Ex.: 20% de entrada + financiamento" className={inputClass} />
        </Field>
        <Button type="submit" disabled={busy} className="h-12">
          <HandCoins className="size-4" aria-hidden="true" />
          Registrar
        </Button>
      </form>
      {data && data.length > 0 ? (
        <ul className="mt-4 divide-y divide-navy-950/10">
          {data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <div>
                <p className="text-[15px] font-bold text-navy-950">{money(p.amount)}</p>
                <p className="text-[12.5px] text-slate">
                  {new Date(`${p.proposed_on}T12:00:00`).toLocaleDateString('pt-BR')} · {PROPOSAL_LABELS[p.status]}
                  {p.terms ? ` · ${p.terms}` : ''}
                </p>
              </div>
              {p.status === 'open' && (
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => void status(p.id, 'accepted')}>
                    Aceita
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => void status(p.id, 'rejected')}>
                    Recusada
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[14px] text-slate">Nenhuma proposta registrada.</p>
      )}
    </Section>
  )
}

function describeEvent(e: LeadEvent): string {
  const d = e.detail ?? {}
  switch (e.kind) {
    case 'created':
      return 'Contato recebido'
    case 'status':
      return `Etapa: ${LEAD_STATUS_LABELS[d.from as LeadStatus] ?? d.from} → ${LEAD_STATUS_LABELS[d.to as LeadStatus] ?? d.to}`
    case 'assigned':
      return 'Responsável alterado'
    case 'note':
      return 'Anotação adicionada'
    case 'task_created':
      return `Agendado: ${String(d.title ?? '')}`
    case 'task_done':
      return `Concluído: ${String(d.title ?? '')}`
    case 'proposal':
      return `Proposta de ${money(Number(d.amount ?? 0))}`
    case 'proposal_status':
      return `Proposta ${PROPOSAL_LABELS[d.to as Proposal['status']]?.toLowerCase() ?? String(d.to)}`
    case 'contact':
      return `Atendimento registrado${d.channel === 'whatsapp' ? ' (WhatsApp)' : d.channel === 'call' ? '' : ''}${d.note ? `: ${String(d.note)}` : ''}`
    default:
      return e.kind
  }
}

export function HistorySection({ tenantId, leadId, version }: { tenantId: string; leadId: string; version: number }) {
  const { data } = useAsyncData(() => listLeadEvents(tenantId, leadId), `events:${leadId}:${version}`)
  if (!data?.length) return null
  return (
    <Section title="Histórico">
      <ol className="space-y-3">
        {data.slice(0, 30).map((e) => (
          <li key={e.id} className="flex gap-3 text-[14px]">
            <CircleDot className="mt-0.5 size-4 shrink-0 text-navy-700" aria-hidden="true" />
            <div>
              <p className="text-navy-950">{describeEvent(e)}</p>
              <p className="text-[12.5px] text-slate">{formatWhen(e.created_at)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/** Valor compacto do negócio para cartões do funil. */
export function DealBadge({ value }: { value?: number | null }) {
  if (!value) return null
  return <span className="text-[12.5px] font-bold text-navy-950">{compactBRL(value)}</span>
}

