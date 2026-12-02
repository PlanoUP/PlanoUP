import { AlertTriangle, ArrowRight, CalendarCheck, HandCoins, Inbox, Target, Timer, TrendingUp, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { compactBRL, crmMetrics, followUpQueue, type LeadLike } from '@/dashboard/crm'
import { listAllTasks, listCrmFields, listLeadEvents, listProposals } from '@/dashboard/crmApi'
import { LEAD_STATUS_LABELS, LEAD_STATUS_ORDER, listLeads, sourceLabel, LEAD_CHANNEL_LABELS } from '@/dashboard/leadsApi'
import { LEAD_STATUS_DOTS } from '@/dashboard/leadStatusTones'
import { useFeatures } from '@/dashboard/useFeatures'
import { useWorkspace } from '@/dashboard/workspace'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePageTitle } from '@/hooks/usePageTitle'
import { cn } from '@/utils/cn'

const PERIODS = [7, 30, 90] as const

function Kpi({ icon, label, value, hint, tone }: { icon: ReactNode; label: string; value: string; hint?: string; tone?: 'alert' }) {
  return (
    <div className={cn('rounded-3xl bg-white p-5 shadow-card', tone === 'alert' && 'ring-2 ring-red-200')}>
      <p className="flex items-center gap-2 text-[13px] font-semibold text-slate">
        {icon}
        {label}
      </p>
      <p className="mt-2 font-display text-[28px] leading-none font-bold tracking-[-0.02em] text-navy-950 tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-[12.5px] text-slate">{hint}</p>}
    </div>
  )
}

/** Painel comercial: só números calculados dos dados reais da conta (sem estimativas inventadas). */
export default function SalesDashboard() {
  usePageTitle('Painel comercial · Painel')
  const ws = useWorkspace()
  const features = useFeatures(ws.tenantId)
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30)
  const [now] = useState(() => Date.now())

  const { data, loading, error } = useAsyncData(async () => {
    const since = new Date(now - 120 * 86_400_000).toISOString()
    const [leads, crm, tasks, proposals, events] = await Promise.all([
      listLeads(ws.tenantId),
      features.saasSchema ? listCrmFields(ws.tenantId).catch(() => new Map()) : Promise.resolve(new Map()),
      features.crmSchema ? listAllTasks(ws.tenantId, since).catch(() => []) : Promise.resolve([]),
      features.crmSchema ? listProposals(ws.tenantId).catch(() => []) : Promise.resolve([]),
      features.crmSchema ? listLeadEvents(ws.tenantId, undefined, since).catch(() => []) : Promise.resolve([]),
    ])
    const merged: LeadLike[] = leads.map((l) => ({ ...l, ...(crm.get(l.id) ?? {}) }))
    return { leads: merged, tasks, proposals, events }
  }, `${ws.tenantId}:${features.saasSchema}:${features.crmSchema}`)

  const metrics = data
    ? crmMetrics({
        ...data,
        days,
        now,
        sourceLabel: (l) => sourceLabel(l.source) ?? LEAD_CHANNEL_LABELS[l.channel as keyof typeof LEAD_CHANNEL_LABELS] ?? l.channel,
      })
    : null
  const scheduled = new Set((data?.tasks ?? []).filter((t) => !t.done_at && t.lead_id).map((t) => t.lead_id!))
  const queue = data ? followUpQueue(data.leads, scheduled, now).slice(0, 8) : []
  const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-navy-950">Painel comercial</h1>
          <p className="mt-1 text-[14.5px] text-slate">Seus contatos, negociações e acompanhamentos, calculados dos dados reais da sua conta.</p>
        </div>
        <div className="flex rounded-full bg-white p-1 shadow-card" role="tablist" aria-label="Período">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={days === p}
              onClick={() => setDays(p)}
              className={cn('h-10 rounded-full px-4 text-[13.5px] font-semibold', days === p ? 'bg-navy-950 text-white' : 'text-navy-950 hover:bg-sand')}
            >
              {p} dias
            </button>
          ))}
        </div>
      </div>

      {!features.crm && (
        <p className="rounded-2xl bg-gold-400/15 p-4 text-[14.5px] text-navy-950">
          O funil completo, a agenda e as propostas fazem parte dos planos com CRM. Aqui você vê os números dos contatos que chegaram.
        </p>
      )}

      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-[15px] text-red-800">
          {error.message}
        </p>
      ) : loading && !metrics ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-3xl bg-white/70" />
          ))}
        </div>
      ) : metrics && metrics.total === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center shadow-card">
          <Inbox className="mx-auto size-8 text-navy-700" aria-hidden="true" />
          <h2 className="mt-3 font-display text-[20px] font-bold text-navy-950">Ainda não há contatos</h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-slate">
            Quando chegarem contatos pelo site, por importação de planilha ou cadastrados por você, os números aparecem aqui.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/dashboard/contatos/novo" className="inline-flex h-11 items-center rounded-full bg-navy-800 px-5 text-sm font-semibold text-white">
              Registrar contato
            </Link>
            <Link to="/dashboard/contatos/importar" className="inline-flex h-11 items-center rounded-full border border-navy-950/15 bg-white px-5 text-sm font-semibold text-navy-800">
              Importar planilha
            </Link>
          </div>
        </div>
      ) : metrics ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi icon={<Inbox className="size-4" aria-hidden="true" />} label={`Contatos nos últimos ${days} dias`} value={String(metrics.inPeriod)} hint={`${metrics.total} no total`} />
            <Kpi icon={<Target className="size-4" aria-hidden="true" />} label="Negociações em aberto" value={String(metrics.openDeals)} />
            <Kpi
              icon={<TrendingUp className="size-4" aria-hidden="true" />}
              label="Taxa de conversão"
              value={pct(metrics.conversionRate)}
              hint={metrics.conversionRate === null ? 'Aparece quando houver ganhos ou perdas no período' : `${metrics.won} ganho(s) · ${metrics.lost} perdido(s) no período`}
            />
            <Kpi
              icon={<AlertTriangle className="size-4" aria-hidden="true" />}
              label="Sem acompanhamento"
              value={String(metrics.forgotten)}
              hint="Contatos parados além do prazo da etapa"
              tone={metrics.forgotten > 0 ? 'alert' : undefined}
            />
            <Kpi icon={<CalendarCheck className="size-4" aria-hidden="true" />} label="Visitas agendadas" value={String(metrics.visitsScheduled)} />
            <Kpi
              icon={<HandCoins className="size-4" aria-hidden="true" />}
              label="Propostas em análise"
              value={String(metrics.proposalsOpen)}
              hint={metrics.proposalsOpen ? compactBRL(metrics.proposalsOpenValue) : undefined}
            />
            <Kpi
              icon={<Trophy className="size-4" aria-hidden="true" />}
              label="Valor em negociação"
              value={metrics.pipelineWithValue ? compactBRL(metrics.pipelineValue) : '—'}
              hint={metrics.pipelineWithValue ? `${metrics.pipelineWithValue} negócio(s) com valor informado` : 'Informe o valor do negócio na ficha do contato'}
            />
            <Kpi
              icon={<Timer className="size-4" aria-hidden="true" />}
              label="Tempo até o 1º atendimento"
              value={metrics.medianFirstResponseHours === null ? '—' : metrics.medianFirstResponseHours < 1 ? '< 1 h' : `${Math.round(metrics.medianFirstResponseHours)} h`}
              hint="Mediana dos contatos do período"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-3xl bg-white p-5 shadow-card sm:p-6">
              <h2 className="font-display text-[19px] font-bold text-navy-950">Precisam de você</h2>
              <p className="mt-1 text-[14px] text-slate">Sem atendimento além do prazo da etapa e sem lembrete marcado.</p>
              {queue.length ? (
                <ul className="mt-4 divide-y divide-navy-950/8">
                  {queue.map(({ lead, idleDays }) => (
                    <li key={lead.id}>
                      <Link to={`/dashboard/contatos/${lead.id}`} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-semibold text-navy-950">{lead.name || 'Sem nome'}</span>
                          <span className="text-[12.5px] text-slate">
                            {LEAD_STATUS_LABELS[lead.status]} · {idleDays} dia{idleDays === 1 ? '' : 's'} sem atendimento
                          </span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-navy-700" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-2xl bg-tour/10 p-4 text-[14.5px] text-tour">Tudo em dia. Nenhum contato esquecido.</p>
              )}
            </section>

            <section className="rounded-3xl bg-white p-5 shadow-card sm:p-6">
              <h2 className="font-display text-[19px] font-bold text-navy-950">Funil agora</h2>
              <ul className="mt-4 space-y-2.5">
                {LEAD_STATUS_ORDER.filter((s) => s !== 'converted' && s !== 'lost').map((s) => {
                  const count = metrics.byStage.find((b) => b.status === s)?.count ?? 0
                  const max = Math.max(1, ...metrics.byStage.map((b) => b.count))
                  return (
                    <li key={s} className="grid grid-cols-[130px_1fr_32px] items-center gap-3 text-[13.5px]">
                      <span className="flex items-center gap-1.5 font-medium text-navy-950">
                        <span className={cn('size-2 rounded-full', LEAD_STATUS_DOTS[s])} aria-hidden="true" />
                        {LEAD_STATUS_LABELS[s]}
                      </span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-navy-950/6">
                        <span className="block h-full rounded-full bg-navy-700" style={{ width: `${(count / max) * 100}%` }} />
                      </span>
                      <span className="text-right font-semibold text-navy-950 tabular-nums">{count}</span>
                    </li>
                  )
                })}
              </ul>
              <h3 className="mt-6 text-[14px] font-semibold text-navy-950">Origem dos contatos ({days} dias)</h3>
              {metrics.bySource.length ? (
                <ul className="mt-2 space-y-1.5 text-[13.5px]">
                  {metrics.bySource.slice(0, 6).map((s) => (
                    <li key={s.source} className="flex justify-between gap-3">
                      <span className="truncate text-navy-950">{s.source}</span>
                      <span className="shrink-0 text-slate tabular-nums">
                        {s.leads} contato(s){s.won ? ` · ${s.won} ganho(s)` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[13.5px] text-slate">Nenhum contato no período.</p>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
