import { CalendarClock, CalendarPlus, Check, ChevronRight, FileSignature, Inbox, MessageCircle, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/dashboard/FormParts'
import { formatWhen, listLeads, whatsappNumber, type Lead } from '@/dashboard/leadsApi'
import { listProperties } from '@/dashboard/propertiesApi'
import { hasCorretorSchema } from '@/dashboard/schema'
import { TASK_KIND_LABELS, completeTask, createTask, listOpenTasks, type CrmTask, type TaskKind } from '@/dashboard/tasksApi'
import { useWorkspace } from '@/dashboard/workspace'
import { useFeatures } from '@/dashboard/useFeatures'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePageTitle } from '@/hooks/usePageTitle'
import { cn } from '@/utils/cn'

const dayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "Hoje", "Amanhã" ou "sexta, 05 dez". */
function dayLabel(d: Date, now: Date): string {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(d) - start(now)) / 86_400_000)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  return dayFmt.format(d).replace('.', '')
}

/** Valor padrão do campo de data: próxima hora cheia, no fuso do aparelho. */
function nextHourLocal(): string {
  const d = new Date(Date.now() + 3_600_000)
  d.setMinutes(0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`
}

/**
 * Agenda do corretor: quem precisa de resposta, visitas e propostas em andamento (a partir do funil) e,
 * quando o banco já tem a tabela de lembretes, os compromissos com data.
 */
export default function Agenda() {
  usePageTitle('Agenda · Painel')
  const ws = useWorkspace()
  const features = useFeatures(ws.tenantId)
  const [reload, setReload] = useState(0)
  const { data, loading, error } = useAsyncData(
    async () => {
      const [leads, properties, withTasks] = await Promise.all([listLeads(ws.tenantId), listProperties(ws.tenantId), hasCorretorSchema()])
      const tasks = withTasks ? await listOpenTasks(ws.tenantId) : null
      return { leads, tasks, properties: new Map(properties.map((p) => [p.id, p.title])) }
    },
    `${ws.tenantId}:${reload}`,
  )
  const [now] = useState(() => new Date())
  const leads = data?.leads ?? []
  const leadById = new Map(leads.map((l) => [l.id, l]))
  const fresh = leads.filter((l) => l.status === 'new').sort((a, b) => a.created_at.localeCompare(b.created_at))
  const visits = leads.filter((l) => l.status === 'visit_scheduled')
  const deals = leads.filter((l) => l.status === 'proposal' || l.status === 'negotiation')
  const propertyOf = (l: Lead) => (l.property_id ? data?.properties.get(l.property_id) : undefined)

  if (!features.loading && !features.crm) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-card">
        <h1 className="font-display text-[22px] font-bold text-navy-950">Agenda faz parte dos planos com CRM</h1>
        <p className="mt-2 text-[15px] text-slate">
          Lembretes, visitas e retornos estão nos planos Impulsigo Pro, 360° e CRM Essencial. Seus contatos continuam chegando normalmente.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-navy-950">Agenda</h1>
        <p className="text-[14.5px] text-slate">Quem espera resposta, visitas e propostas, em ordem de prioridade.</p>
      </header>

      {error && <p className="rounded-2xl bg-red-50 p-4 text-[14px] text-red-800">{error.message}</p>}
      {loading && !data && <div className="h-40 animate-pulse rounded-3xl bg-white/70" aria-label="Carregando" />}

      {data && (
        <>
          {data.tasks && (
            <Tasks
              tasks={data.tasks}
              leads={leads}
              now={now}
              leadName={(id) => (id ? leadById.get(id)?.name : undefined) ?? null}
              onChange={() => setReload((n) => n + 1)}
            />
          )}

          <Group icon={Inbox} title="Responder agora" empty="Nenhum contato novo esperando resposta." count={fresh.length}>
            {fresh.map((l) => (
              <LeadRow key={l.id} lead={l} detail={`${propertyOf(l) ?? 'Sem imóvel'} · chegou ${formatWhen(l.created_at)}`} urgent />
            ))}
          </Group>
          <Group icon={CalendarClock} title="Visitas agendadas" empty="Nenhuma visita no funil. Mova o contato para “Visita agendada”." count={visits.length}>
            {visits.map((l) => (
              <LeadRow key={l.id} lead={l} detail={propertyOf(l) ?? 'Imóvel a definir'} />
            ))}
          </Group>
          <Group icon={FileSignature} title="Propostas e negociações" empty="Nenhuma proposta em andamento." count={deals.length}>
            {deals.map((l) => (
              <LeadRow key={l.id} lead={l} detail={`${l.status === 'proposal' ? 'Proposta' : 'Negociação'} · ${propertyOf(l) ?? 'Imóvel a definir'}`} />
            ))}
          </Group>
        </>
      )}
    </div>
  )
}

function Group({ icon: Icon, title, count, empty, children }: { icon: LucideIcon; title: string; count: number; empty: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-4 shadow-card sm:p-5">
      <h2 className="flex items-center gap-2 font-display text-[17px] font-bold text-navy-950">
        <Icon className="size-[18px] text-navy-800" aria-hidden="true" />
        {title}
        <span className="ml-auto rounded-full bg-sand px-2.5 text-[12.5px] font-semibold text-slate tabular-nums">{count}</span>
      </h2>
      {count ? <ul className="mt-3 divide-y divide-navy-950/6">{children}</ul> : <p className="mt-3 text-[14px] text-slate">{empty}</p>}
    </section>
  )
}

function LeadRow({ lead, detail, urgent = false }: { lead: Lead; detail: string; urgent?: boolean }) {
  const wa = whatsappNumber(lead.phone)
  return (
    <li className="flex items-center gap-2">
      <Link to={`/dashboard/contatos/${lead.id}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2">
        {urgent && <span className="size-2 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />}
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-navy-950">{lead.name || 'Sem nome'}</span>
          <span className="block truncate text-[13px] text-slate">{detail}</span>
        </span>
        <ChevronRight className="ml-auto size-4 shrink-0 text-slate" aria-hidden="true" />
      </Link>
      {wa && (
        <a
          href={`https://wa.me/${wa}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp de ${lead.name || 'contato'}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1f8a5b] text-white"
        >
          <MessageCircle className="size-5" aria-hidden="true" />
        </a>
      )}
    </li>
  )
}

function Tasks({
  tasks,
  leads,
  now,
  leadName,
  onChange,
}: {
  tasks: CrmTask[]
  leads: Lead[]
  now: Date
  leadName: (id: string | null) => string | null
  onChange: () => void
}) {
  const ws = useWorkspace()
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ title: '', kind: 'visit' as TaskKind, due: nextHourLocal(), lead: '' })

  const done = async (t: CrmTask) => {
    setBusy(t.id)
    setError(null)
    try {
      await completeTask(ws.tenantId, t.id)
      onChange()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível concluir.')
    } finally {
      setBusy(null)
    }
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setBusy('new')
    setError(null)
    try {
      const lead = leads.find((l) => l.id === form.lead)
      await createTask(ws.tenantId, {
        title: form.title,
        kind: form.kind,
        due_at: new Date(form.due).toISOString(),
        lead_id: lead?.id ?? null,
        property_id: lead?.property_id ?? null,
      })
      setForm({ title: '', kind: 'visit', due: nextHourLocal(), lead: '' })
      setAdding(false)
      onChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setBusy(null)
    }
  }

  // Agrupa por dia; atrasados primeiro.
  const groups = new Map<string, CrmTask[]>()
  for (const t of tasks) {
    const d = new Date(t.due_at)
    const key = d < now ? 'Atrasados' : dayLabel(d, now)
    groups.set(key, [...(groups.get(key) ?? []), t])
  }

  return (
    <section className="rounded-3xl bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2">
        <h2 className="flex items-center gap-2 font-display text-[17px] font-bold text-navy-950">
          <CalendarClock className="size-[18px] text-navy-800" aria-hidden="true" />
          Compromissos
        </h2>
        <Button variant="outline" className="ml-auto" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
          <CalendarPlus className="size-4" aria-hidden="true" /> Novo
        </Button>
      </div>

      {adding && (
        <form onSubmit={add} className="mt-4 grid gap-3 rounded-2xl bg-sand p-4 sm:grid-cols-2">
          <label className="block text-[14px] font-semibold text-navy-950 sm:col-span-2">
            O que fazer
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value.slice(0, 140) })}
              placeholder="Ex.: Visita na casa do Capim Macio"
              className={inputClass}
              required
            />
          </label>
          <label className="block text-[14px] font-semibold text-navy-950">
            Tipo
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as TaskKind })} className={inputClass}>
              {(Object.keys(TASK_KIND_LABELS) as TaskKind[]).map((k) => (
                <option key={k} value={k}>
                  {TASK_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[14px] font-semibold text-navy-950">
            Quando
            <input type="datetime-local" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} className={inputClass} required />
          </label>
          <label className="block text-[14px] font-semibold text-navy-950 sm:col-span-2">
            Contato (opcional)
            <select value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })} className={inputClass}>
              <option value="">Nenhum</option>
              {leads
                .filter((l) => l.status !== 'converted' && l.status !== 'lost')
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name || 'Sem nome'}
                  </option>
                ))}
            </select>
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={busy === 'new'} className="flex-1 sm:flex-none">
              {busy === 'new' ? 'Salvando…' : 'Salvar compromisso'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[13.5px] font-medium text-red-700">
          {error}
        </p>
      )}

      {tasks.length === 0 ? (
        <p className="mt-3 text-[14px] text-slate">Nenhum compromisso em aberto.</p>
      ) : (
        [...groups.entries()].map(([day, items]) => (
          <div key={day} className="mt-4">
            <p className={cn('text-[12px] font-bold tracking-[0.12em] uppercase', day === 'Atrasados' ? 'text-red-700' : 'text-slate')}>{day}</p>
            <ul className="mt-1 divide-y divide-navy-950/6">
              {items.map((t) => (
                <li key={t.id} className="flex min-h-14 items-center gap-3 py-2">
                  <span className="w-12 shrink-0 text-[14px] font-semibold text-navy-950 tabular-nums">{timeFmt.format(new Date(t.due_at))}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-navy-950">{t.title}</span>
                    <span className="block truncate text-[13px] text-slate">
                      {TASK_KIND_LABELS[t.kind]}
                      {leadName(t.lead_id) ? ` · ${leadName(t.lead_id)}` : ''}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void done(t)}
                    disabled={busy === t.id}
                    aria-label={`Concluir: ${t.title}`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full border border-navy-950/15 text-navy-800 hover:bg-sand disabled:opacity-50"
                  >
                    <Check className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  )
}
