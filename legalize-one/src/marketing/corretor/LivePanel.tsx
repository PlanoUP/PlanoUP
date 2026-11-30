import {
  BellRing,
  CalendarClock,
  CalendarPlus,
  Check,
  FileSignature,
  Globe,
  Home,
  Inbox,
  LayoutDashboard,
  Megaphone,
  PencilLine,
  RotateCcw,
  UserPlus,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { DailyChart } from '@/dashboard/DailyChart'
import { LeadBoard } from '@/dashboard/LeadBoard'
import { LEAD_STATUS_LABELS, LEAD_STATUS_ORDER, isOpenLead, type Lead, type LeadStatus } from '@/dashboard/leadsApi'
import { track } from '@/lib/analytics'
import { cn } from '@/utils/cn'
import { formatPrice } from '@/utils/format'
import { DEMO_PERSON, demoDaily, demoLeads, demoProperties } from '../demoData'
import { Kicker, Reveal, ScaledScreen, Soon } from '../primitives'
import { SiteScreen } from '../screens/screens'

type Tab = 'overview' | 'properties' | 'crm' | 'agenda' | 'marketing' | 'finance' | 'site'
const TABS: { id: Tab; label: string; icon: LucideIcon; preview?: boolean }[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'properties', label: 'Meus imóveis', icon: Home },
  { id: 'crm', label: 'CRM', icon: Inbox },
  { id: 'agenda', label: 'Agenda', icon: CalendarClock },
  { id: 'marketing', label: 'Marketing', icon: Megaphone, preview: true },
  { id: 'finance', label: 'Financeiro', icon: Wallet, preview: true },
  { id: 'site', label: 'Meu site', icon: Globe },
]

const ACTIONS = [
  { id: 'lead', label: 'Simular novo contato', icon: UserPlus },
  { id: 'visit', label: 'Agendar visita', icon: CalendarPlus },
  { id: 'proposal', label: 'Registrar proposta', icon: FileSignature },
  { id: 'property', label: 'Atualizar imóvel', icon: PencilLine },
] as const

const STAGES = LEAD_STATUS_ORDER.slice(0, 6) as LeadStatus[]
const NEW_NAMES = ['Ana Beatriz', 'Thiago Nunes', 'Renata Souza', 'Diego Freitas', 'Camila Prado', 'Gustavo Reis', 'Larissa Melo']
const ORIGINS = ['pelo Instagram', 'pelo Google', 'pelo seu site', 'pela placa (QR Code)']
const SLOTS = ['Amanhã, 9h', 'Amanhã, 15h', 'Sexta, 11h', 'Sábado, 10h', 'Sábado, 14h', 'Segunda, 18h']

interface Visit { id: string; lead: string; property: string; when: string }
interface Proposal { id: string; lead: string; property: string; value: number }
interface Activity { id: number; text: string; icon: LucideIcon }
interface Listing { id: string; title: string; price: number; status: 'Disponível' | 'Reservado'; views: number; updated: boolean }

/** Hora atual para os contatos simulados (chamada só em cliques). */
const nowIso = () => new Date().toISOString()
const titleOf = (id: string | null) => demoProperties.find((p) => p.id === id)?.title ?? 'Imóvel do portfólio'
const shortTitle = (t: string) => (t.length > 34 ? `${t.slice(0, 32)}…` : t)

/**
 * Painel ao vivo: o mesmo funil (LeadBoard) e gráfico (DailyChart) do painel real, com estado só no
 * navegador. Nenhuma ação sai desta página — nada toca o banco de produção.
 */
export function LivePanel() {
  const baseId = useId()
  const [tab, setTab] = useState<Tab>('overview')
  const [leads, setLeads] = useState<Lead[]>(() => demoLeads())
  const [visits, setVisits] = useState<Visit[]>([
    { id: 'v1', lead: 'Patrícia Rocha', property: titleOf(demoProperties[2]?.id ?? null), when: 'Amanhã, 10h' },
  ])
  const [proposals, setProposals] = useState<Proposal[]>([
    { id: 'p1', lead: 'Fernanda Dias', property: demoProperties[0]?.title ?? '', value: Math.round((demoProperties[0]?.price ?? 0) * 0.96) },
  ])
  const [listings, setListings] = useState<Listing[]>(() =>
    demoProperties.map((p, i) => ({ id: p.id, title: p.title, price: p.price, status: 'Disponível', views: 412 - i * 53, updated: false })),
  )
  const [activity, setActivity] = useState<Activity[]>([
    { id: 1, text: 'Juliana Costa pediu informações do apartamento', icon: Inbox },
    { id: 2, text: 'Visita com Patrícia Rocha confirmada', icon: CalendarClock },
  ])
  const [toast, setToast] = useState<{ id: number; title: string; text: string } | null>(null)
  const seq = useRef(10)
  const interacted = useRef(false)
  const daily = useMemo(() => demoDaily(30), [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(t)
  }, [toast])

  const log = (action: string, text: string, icon: LucideIcon, notify?: string) => {
    const id = ++seq.current
    setActivity((a) => [{ id, text, icon }, ...a].slice(0, 6))
    if (notify) setToast({ id, title: notify, text })
    track('live_panel_action', { action, first: !interacted.current })
    interacted.current = true
  }

  const simulateLead = () => {
    const n = seq.current
    const prop = demoProperties[n % demoProperties.length]
    const name = NEW_NAMES[n % NEW_NAMES.length]
    const now = nowIso()
    const lead = { ...demoLeads()[0], id: `sim-${n}`, name, status: 'new', property_id: prop?.id ?? null, created_at: now, updated_at: now } as Lead
    setLeads((l) => [lead, ...l])
    log('new_lead', `${name} quer saber do imóvel “${shortTitle(prop?.title ?? '')}” · veio ${ORIGINS[n % ORIGINS.length]}`, UserPlus, 'Novo contato')
  }

  const scheduleVisit = () => {
    const target = leads.find((l) => l.status === 'new' || l.status === 'contacted' || l.status === 'qualified')
    if (!target) return log('visit_none', 'Nenhum contato aguardando visita — simule um novo contato', CalendarPlus, 'Agenda')
    const when = SLOTS[visits.length % SLOTS.length]
    setLeads((ls) => ls.map((l) => (l.id === target.id ? { ...l, status: 'visit_scheduled' } : l)))
    setVisits((v) => [...v, { id: `v${seq.current}`, lead: target.name ?? 'Contato', property: titleOf(target.property_id), when }])
    log('schedule_visit', `Visita com ${target.name} agendada para ${when.toLowerCase()}`, CalendarPlus, 'Visita agendada')
  }

  const sendProposal = () => {
    const target = leads.find((l) => l.status === 'visit_scheduled' || l.status === 'negotiation' || l.status === 'qualified')
    if (!target) return log('proposal_none', 'Agende uma visita antes de registrar a proposta', FileSignature, 'Proposta')
    const price = demoProperties.find((p) => p.id === target.property_id)?.price ?? 450000
    const value = Math.round((price * 0.95) / 1000) * 1000
    setLeads((ls) => ls.map((l) => (l.id === target.id ? { ...l, status: 'proposal' } : l)))
    setProposals((p) => [{ id: `p${seq.current}`, lead: target.name ?? 'Contato', property: titleOf(target.property_id), value }, ...p])
    log('proposal', `Proposta de ${formatPrice(value)} registrada para ${target.name}`, FileSignature, 'Proposta registrada')
  }

  const moveLead = (lead: Lead, status: LeadStatus) => {
    if (lead.status === status) return
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, status } : l)))
    log('move_card', `${lead.name} foi para “${LEAD_STATUS_LABELS[status]}”`, Check)
  }

  const updateListing = (id: string) => {
    const item = listings.find((l) => l.id === id)
    if (!item) return
    const status = item.status === 'Disponível' ? 'Reservado' : 'Disponível'
    setListings((ls) => ls.map((l) => (l.id === id ? { ...l, status, updated: true } : l)))
    log('update_property', `“${shortTitle(item.title)}” agora está ${status.toLowerCase()} no site`, PencilLine, 'Imóvel atualizado')
  }

  const reset = () => {
    setLeads(demoLeads())
    setVisits((v) => v.slice(0, 1))
    setProposals((p) => p.slice(-1))
    setListings((ls) => ls.map((l) => ({ ...l, status: 'Disponível', updated: false })))
    setActivity((a) => a.slice(-2))
    setToast(null)
  }

  const visitors = daily.reduce((a, d) => a + d.visitors, 0)
  const baseContacts = daily.reduce((a, d) => a + d.contacts, 0)
  const added = leads.filter((l) => l.id.startsWith('sim-')).length
  const open = leads.filter((l) => isOpenLead(l.status)).length
  const fresh = leads.filter((l) => l.status === 'new').length

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const next = TABS[(i + dir + TABS.length) % TABS.length]
    setTab(next.id)
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus()
  }

  const runAction = (id: (typeof ACTIONS)[number]['id']) => {
    if (id === 'lead') simulateLead()
    else if (id === 'visit') scheduleVisit()
    else if (id === 'proposal') sendProposal()
    else {
      setTab('properties')
      updateListing(listings[0].id)
    }
  }

  return (
    <section id="painel" className="scroll-mt-16 bg-ipg-ink py-24 text-white sm:py-32" aria-labelledby="painel-titulo">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker index="04" dark>
              Painel ao vivo
            </Kicker>
            <h2 id="painel-titulo" className="mt-5 max-w-[17ch] font-display text-[36px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[54px]">
              Mexa no painel. Ele responde.
            </h2>
          </div>
          <p className="max-w-[28rem] text-[16px] leading-relaxed text-white/60">
            Simule a rotina de um corretor: chega um contato, você agenda a visita, registra a proposta e arrasta o cartão no funil. Dados fictícios —
            nada é salvo.
          </p>
        </Reveal>

        <Reveal className="mt-12">
          <div className="relative overflow-hidden rounded-[24px] bg-sand text-navy-950 shadow-[0_60px_120px_-50px_rgb(37_99_235/0.55)] ring-1 ring-white/10">
            {/* Barra da janela */}
            <div className="flex items-center gap-3 bg-[#0d1a3a] px-4 py-3 text-white">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-white/25" />
                <span className="size-2.5 rounded-full bg-white/25" />
                <span className="size-2.5 rounded-full bg-white/25" />
              </span>
              <span className="truncate text-[12.5px] text-white/70">Painel de {DEMO_PERSON.name} · demonstração</span>
              <button type="button" onClick={reset} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] text-white/75 hover:bg-white/10 hover:text-white">
                <RotateCcw className="size-3.5" aria-hidden="true" /> Recomeçar
              </button>
            </div>

            {/* Abas */}
            <div role="tablist" aria-label="Áreas do painel" className="flex gap-1 overflow-x-auto border-b border-navy-950/8 bg-white px-3 py-2 [scrollbar-width:none]">
              {TABS.map((t, i) => (
                <button
                  key={t.id}
                  id={`${baseId}-tab-${t.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={cn(
                    'inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold transition-colors',
                    tab === t.id ? 'bg-navy-950 text-white' : 'text-navy-950 hover:bg-navy-950/5',
                  )}
                >
                  <t.icon className="size-4" aria-hidden="true" />
                  {t.label}
                  {t.id === 'crm' && fresh > 0 && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-navy-950">{fresh}</span>
                  )}
                  {t.preview && <span className="rounded-full bg-navy-950/8 px-1.5 text-[10px] font-bold tracking-wide text-slate uppercase">Prévia</span>}
                </button>
              ))}
            </div>

            <div className="grid lg:grid-cols-[1fr_272px]">
              <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} className="min-h-[380px] min-w-0 p-4 sm:p-6 lg:min-h-[520px]">
                {tab === 'overview' && (
                  <div className="ipg-pop" key="overview">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Olá, Lucas!</p>
                    <p className="text-[13.5px] text-slate">Resumo dos últimos 30 dias · dados ilustrativos</p>
                    <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
                      <Kpi label="Visitantes no site" value={visitors.toLocaleString('pt-BR')} />
                      <Kpi label="Contatos recebidos" value={String(baseContacts + added)} highlight={added > 0} />
                      <Kpi label="Visitas agendadas" value={String(visits.length + 8)} highlight={visits.length > 1} />
                      <Kpi label="Propostas em aberto" value={String(proposals.length)} highlight={proposals.length > 1} />
                    </div>
                    <div className="mt-4 rounded-2xl bg-white p-4 shadow-card">
                      <p className="mb-2 font-display text-[15px] font-bold">Visitantes por dia</p>
                      <DailyChart data={daily} />
                    </div>
                  </div>
                )}

                {tab === 'properties' && (
                  <div className="ipg-pop" key="properties">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Meus imóveis</p>
                    <p className="text-[13.5px] text-slate">A alteração aparece no site na mesma hora.</p>
                    <ul className="mt-4 space-y-2">
                      {listings.map((l) => {
                        const p = demoProperties.find((x) => x.id === l.id)
                        return (
                          <li key={l.id} className={cn('flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card transition', l.updated && 'ring-2 ring-emerald-500/50')}>
                            <img src={p?.gallery[0]?.src} alt="" className="size-14 shrink-0 rounded-xl bg-sand-200 object-cover" loading="lazy" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14.5px] font-semibold">{l.title}</span>
                              <span className="block text-[12.5px] text-slate">
                                {formatPrice(l.price)} · {l.views} visualizações
                              </span>
                            </span>
                            <span
                              className={cn(
                                'hidden rounded-full px-2.5 py-1 text-[12px] font-semibold sm:inline',
                                l.status === 'Disponível' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700',
                              )}
                            >
                              {l.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateListing(l.id)}
                              className="h-9 shrink-0 rounded-full border border-navy-950/12 px-3 text-[12.5px] font-semibold hover:border-navy-800"
                            >
                              {l.status === 'Disponível' ? 'Reservar' : 'Liberar'}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {tab === 'crm' && (
                  <div className="ipg-pop" key="crm">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Funil de vendas</p>
                    <p className="text-[13.5px] text-slate">
                      {open} contatos em aberto. Arraste o cartão (no computador) ou troque a etapa no próprio cartão.
                    </p>
                    <LeadBoard
                      stages={STAGES}
                      leads={leads.filter((l) => STAGES.includes(l.status))}
                      propertyOf={(l) => (l.property_id ? { title: titleOf(l.property_id), code: null } : undefined)}
                      onMove={moveLead}
                      linkTo={null}
                    />
                  </div>
                )}

                {tab === 'agenda' && (
                  <div className="ipg-pop" key="agenda">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Agenda de visitas</p>
                    <p className="text-[13.5px] text-slate">Visitas marcadas a partir do funil.</p>
                    <ul className="mt-4 space-y-2">
                      {visits.map((v) => (
                        <li key={v.id} className="ipg-pop flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-card">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-950 text-white">
                            <CalendarClock className="size-5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[14.5px] font-semibold">{v.when}</span>
                            <span className="block truncate text-[12.5px] text-slate">
                              {v.lead} · {v.property}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={scheduleVisit} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-navy-950 px-5 text-[14px] font-semibold text-white">
                      <CalendarPlus className="size-4" aria-hidden="true" /> Agendar próxima visita
                    </button>
                    <p className="mt-3 text-[12.5px] text-slate">Lembretes automáticos por WhatsApp e sincronização com o Google Agenda: <Soon /></p>
                  </div>
                )}

                {tab === 'marketing' && (
                  <div className="ipg-pop" key="marketing">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Divulgação</p>
                    <p className="text-[13.5px] text-slate">Prévia da central de divulgação. Hoje o site já gera um link por imóvel para compartilhar.</p>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {[
                        { t: 'Link de cada imóvel para WhatsApp e Instagram', ok: true },
                        { t: 'Origem de cada visitante (Instagram, Google, placa)', ok: true },
                        { t: 'Posts prontos com as fotos do imóvel', ok: false },
                        { t: 'QR Code rastreável para placas', ok: false },
                      ].map((m) => (
                        <li key={m.t} className="flex items-start gap-3 rounded-2xl bg-white p-4 text-[14px] shadow-card">
                          {m.ok ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" /> : <BellRing className="mt-0.5 size-4 shrink-0 text-slate" aria-hidden="true" />}
                          <span>
                            {m.t} {!m.ok && <Soon />}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {tab === 'finance' && (
                  <div className="ipg-pop" key="finance">
                    <p className="flex flex-wrap items-center gap-2 font-display text-[24px] font-bold tracking-[-0.02em]">
                      Financeiro <Soon>Prévia</Soon>
                    </p>
                    <p className="text-[13.5px] text-slate">Como vai funcionar: comissões previstas a partir das propostas do funil.</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Kpi label="Propostas registradas" value={String(proposals.length)} />
                      <Kpi label="Valor em negociação" value={formatPrice(proposals.reduce((a, p) => a + p.value, 0))} />
                    </div>
                    <ul className="mt-4 space-y-2">
                      {proposals.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-[14px] shadow-card">
                          <span className="min-w-0">
                            <span className="block font-semibold">{p.lead}</span>
                            <span className="block truncate text-[12.5px] text-slate">{p.property}</span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums">{formatPrice(p.value)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[12.5px] text-slate">Exemplo fictício. O módulo financeiro ainda não faz parte dos planos.</p>
                  </div>
                )}

                {tab === 'site' && (
                  <div className="ipg-pop" key="site">
                    <p className="font-display text-[24px] font-bold tracking-[-0.02em]">Meu site</p>
                    <p className="text-[13.5px] text-slate">O que o cliente vê. Quer ver com o seu nome e suas cores?</p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px]">
                      <div className="aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-navy-950/10">
                        <ScaledScreen width={1280}>
                          <SiteScreen />
                        </ScaledScreen>
                      </div>
                      <div className="hidden aspect-[9/16] overflow-hidden rounded-2xl ring-1 ring-navy-950/10 sm:block">
                        <ScaledScreen width={390}>
                          <SiteScreen showProperties={2} />
                        </ScaledScreen>
                      </div>
                    </div>
                    <a href="#criar" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-navy-950 px-5 text-[14px] font-semibold text-white">
                      Personalizar com os meus dados
                    </a>
                  </div>
                )}
              </div>

              {/* Simulações + atividade */}
              <aside className="order-first border-b border-navy-950/8 bg-white/60 p-4 sm:p-5 lg:order-none lg:border-b-0 lg:border-l" aria-label="Simulações">
                <p className="text-[11px] font-bold tracking-[0.14em] text-slate uppercase">Simule</p>
                <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
                  {ACTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => runAction(a.id)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-[13.5px] font-semibold shadow-card ring-1 ring-navy-950/5 transition hover:-translate-y-px hover:ring-navy-800/30"
                    >
                      <a.icon className="size-4 shrink-0 text-ipg-blue" aria-hidden="true" />
                      {a.label}
                    </button>
                  ))}
                </div>
                <p className="mt-5 text-[11px] font-bold tracking-[0.14em] text-slate uppercase lg:mt-6">Atividade</p>
                <ul className="mt-3 space-y-2.5" aria-live="polite">
                  {activity.map((a, i) => (
                    <li key={a.id} className={cn('ipg-pop flex gap-2.5 text-[12.5px] leading-snug text-navy-950/80', i > 1 && 'hidden lg:flex')}>
                      <a.icon className="mt-0.5 size-3.5 shrink-0 text-slate" aria-hidden="true" />
                      {a.text}
                    </li>
                  ))}
                </ul>
              </aside>
            </div>

            {toast && (
              <div
                key={toast.id}
                role="status"
                className="ipg-pop absolute top-16 right-3 z-10 w-[min(320px,calc(100%-24px))] rounded-2xl bg-navy-950 p-4 text-white shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)]"
              >
                <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-gold-400 uppercase">
                  <BellRing className="size-3.5" aria-hidden="true" /> {toast.title}
                </p>
                <p className="mt-1 text-[13.5px] leading-snug">{toast.text}</p>
              </div>
            )}
          </div>
          <p className="mt-4 text-center text-[12.5px] text-white/60">
            Visão geral, Meus imóveis, CRM, Agenda e Meu site existem no produto. Marketing e Financeiro são prévias do que vem a seguir.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

function Kpi({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={cn('rounded-2xl bg-white p-4 shadow-card transition', highlight && 'ring-2 ring-emerald-500/40')}>
      <p className="text-[12.5px] text-slate">{label}</p>
      <p className="mt-1 font-display text-[24px] font-bold tracking-[-0.02em] tabular-nums">{value}</p>
    </div>
  )
}

