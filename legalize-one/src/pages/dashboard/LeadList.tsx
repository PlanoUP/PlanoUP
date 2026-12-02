import { Columns3, Download, List, Plus, Search, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { downloadCsv, toCsv, today } from '@/dashboard/exportCsv'
import { BASIC_STAGES, daysSince, stageSince, type LeadLike } from '@/dashboard/crm'
import { listCrmFields } from '@/dashboard/crmApi'
import { LeadBoard } from '@/dashboard/LeadBoard'
import { LeadStatusBadge } from '@/dashboard/LeadStatusBadge'
import {
  LEAD_CHANNEL_LABELS,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_LEGACY,
  availableLeadStages,
  formatWhen,
  isOpenLead,
  listLeads,
  sourceLabel,
  updateLead,
  type Lead,
  type LeadStatus,
} from '@/dashboard/leadsApi'
import { listProperties } from '@/dashboard/propertiesApi'
import { useFeatures } from '@/dashboard/useFeatures'
import { useWorkspace } from '@/dashboard/workspace'
import { useAsyncData } from '@/hooks/useAsyncData'
import { usePageTitle } from '@/hooks/usePageTitle'
import { cn } from '@/utils/cn'
import { formatPhoneBR, normalizeText } from '@/utils/format'

type Filter = LeadStatus | 'open' | 'all'
const FILTER_LABELS: Record<Filter, string> = { ...LEAD_STATUS_LABELS, open: 'Em aberto', all: 'Todos' }

export default function LeadList() {
  usePageTitle('Contatos · Painel')
  const ws = useWorkspace()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const filter = (params.get('status') as Filter | null) ?? 'open'
  const view = params.get('ver') === 'funil' ? 'board' : 'list'
  const features = useFeatures(ws.tenantId)
  const { data, loading, error } = useAsyncData(
    async () => {
      const [leads, properties, stages, crm] = await Promise.all([
        listLeads(ws.tenantId),
        listProperties(ws.tenantId),
        availableLeadStages(),
        features.saasSchema ? listCrmFields(ws.tenantId).catch(() => null) : Promise.resolve(null),
      ])
      return { leads, stages, crm, properties: new Map(properties.map((p) => [p.id, p])) }
    },
    `${ws.tenantId}:${features.saasSchema}`,
  )
  // Mudanças de etapa feitas no funil (aplicadas na hora; desfeitas se o banco recusar).
  const [moved, setMoved] = useState<Record<string, LeadStatus>>({})
  const [moveError, setMoveError] = useState<string | null>(null)
  const allStages = data?.stages ?? LEAD_STATUS_LEGACY
  const stages = features.crm ? allStages : allStages.filter((st) => BASIC_STAGES.includes(st))
  const extras = data?.crm
    ? (l: Lead) => {
        const f = data.crm!.get(l.id)
        if (!f) return undefined
        return { days: daysSince(stageSince({ ...l, ...f } as LeadLike)), value: f.deal_value ? Number(f.deal_value) : null, tags: f.tags ?? [] }
      }
    : undefined
  const filters: Filter[] = ['open', ...stages, 'all']

  const leads = (data?.leads ?? []).map((l) => (moved[l.id] ? { ...l, status: moved[l.id] } : l))

  function set(next: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k)
      else p.set(k, v)
    }
    setParams(p, { replace: true })
  }

  async function move(lead: Lead, status: LeadStatus) {
    if (lead.status === status) return
    const before = lead.status
    setMoveError(null)
    setMoved((m) => ({ ...m, [lead.id]: status }))
    try {
      await updateLead(ws.tenantId, lead.id, { status })
    } catch (e) {
      setMoved((m) => ({ ...m, [lead.id]: before }))
      setMoveError(e instanceof Error ? e.message : 'Não foi possível mudar a etapa.')
    }
  }
  const propertyOf = (l: Lead) => (l.property_id ? data?.properties.get(l.property_id) : undefined)
  const matches = (l: Lead) => {
    if (!query) return true
    const p = propertyOf(l)
    const hay = normalizeText([l.name, l.phone, l.email, l.message, p?.title, p?.code].filter(Boolean).join(' '))
    return normalizeText(query)
      .split(/\s+/)
      .every((t) => hay.includes(t) || (/^\d+$/.test(t) && (l.phone ?? '').includes(t)))
  }
  const inFilter = (l: Lead, f: Filter) => (f === 'all' ? true : f === 'open' ? isOpenLead(l.status) : l.status === f)
  const visible = leads.filter((l) => inFilter(l, filter) && matches(l))
  const searched = leads.filter(matches)

  function exportLeads() {
    const csv = toCsv(leads, [
      { header: 'Recebido em', value: (l) => new Date(l.created_at).toLocaleString('pt-BR') },
      { header: 'Nome', value: (l) => l.name },
      { header: 'Telefone', value: (l) => l.phone },
      { header: 'E-mail', value: (l) => l.email },
      { header: 'Situação', value: (l) => LEAD_STATUS_LABELS[l.status] },
      { header: 'Canal', value: (l) => LEAD_CHANNEL_LABELS[l.channel] },
      { header: 'Origem', value: (l) => sourceLabel(l.source) },
      { header: 'Imóvel', value: (l) => { const p = propertyOf(l); return p ? `${p.code ? `${p.code} — ` : ''}${p.title}` : '' } },
      { header: 'Mensagem', value: (l) => l.message },
      { header: 'Campanha', value: (l) => [l.utm_source, l.utm_medium, l.utm_campaign].filter(Boolean).join(' / ') },
    ])
    downloadCsv(`contatos-${ws.tenantSlug}-${today()}.csv`, csv)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-navy-950">Contatos</h1>
          <p className="mt-1 text-[14.5px] text-slate">
            {ws.kind === 'solo' ? 'Quem procurou você pelo site, WhatsApp e indicações.' : ws.can('leads.view_all') ? 'Todos os contatos da imobiliária.' : 'Contatos sob sua responsabilidade.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!leads.length} onClick={exportLeads}>
            <Download className="size-4" aria-hidden="true" />
            Exportar planilha
          </Button>
          <ButtonLink to="/dashboard/contatos/importar" variant="outline">
            <Upload className="size-4" aria-hidden="true" />
            Importar
          </ButtonLink>
          <ButtonLink to="/dashboard/contatos/novo">
            <Plus className="size-4" aria-hidden="true" />
            Registrar contato
          </ButtonLink>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Buscar contato</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, telefone, e-mail ou imóvel"
              className="h-12 w-full rounded-full border border-navy-950/12 bg-white pr-4 pl-11 text-[16px] text-navy-950 outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/15"
            />
          </label>
          <div className="flex self-start rounded-full bg-white p-1 shadow-card sm:self-auto" role="tablist" aria-label="Modo de exibição">
            {(
              [
                ['list', 'Lista', List],
                ['board', 'Funil', Columns3],
              ] as const
            ).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => set({ ver: v === 'board' ? 'funil' : null })}
                className={cn(
                  'inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold',
                  view === v ? 'bg-navy-950 text-white' : 'text-navy-950 hover:bg-sand',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
        {view === 'list' && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Situação">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => set({ status: f === 'open' ? null : f })}
                className={cn(
                  'h-11 sm:h-9 shrink-0 rounded-full px-4 text-[13.5px] font-semibold transition-colors',
                  filter === f ? 'bg-navy-950 text-white' : 'bg-white text-navy-950 hover:bg-sand-200',
                )}
              >
                {FILTER_LABELS[f]}
                {data && <span className="ml-1.5 opacity-60 tabular-nums">{leads.filter((l) => inFilter(l, f)).length}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {moveError && (
        <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-4 text-[14.5px] text-red-800">
          {moveError}
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-[15px] text-red-800">
          {error.message}
        </p>
      ) : loading && !data ? (
        <ul className="mt-6 space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-20 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </ul>
      ) : view === 'board' && leads.length > 0 ? (
        <LeadBoard
          stages={stages}
          leads={searched}
          propertyOf={propertyOf}
          onMove={(lead, status) => void move(lead, status)}
          extras={extras}
        />
      ) : visible.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-card">
          <p className="text-[15px] text-slate">
            {leads.length === 0
              ? 'Nenhum contato ainda. Os pedidos feitos pelo site aparecem aqui automaticamente.'
              : 'Nenhum contato com esses filtros.'}
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {visible.map((l) => {
            const p = propertyOf(l)
            return (
              <li key={l.id}>
                <Link
                  to={`/dashboard/contatos/${l.id}`}
                  className={cn(
                    'flex items-start gap-4 rounded-2xl bg-white p-4 shadow-card transition-shadow hover:shadow-float',
                    l.status === 'new' && 'ring-2 ring-gold-500/60',
                  )}
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-950 font-display text-[16px] font-bold text-gold-400">
                    {(l.name ?? '?').trim().charAt(0).toUpperCase() || '?'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[16px] font-semibold text-navy-950">{l.name || 'Sem nome'}</span>
                      <LeadStatusBadge status={l.status} />
                    </span>
                    <span className="mt-0.5 block truncate text-[14px] text-navy-950/80">
                      {[l.phone && formatPhoneBR(l.phone), l.email].filter(Boolean).join(' · ') || 'Sem telefone ou e-mail'}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-slate">
                      {LEAD_CHANNEL_LABELS[l.channel]}
                      {p ? ` · ${p.code ? `${p.code} — ` : ''}${p.title}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-[12.5px] text-slate">{formatWhen(l.created_at)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

