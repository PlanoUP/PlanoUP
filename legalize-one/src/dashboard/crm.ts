/**
 * CRM Essencial — regras puras (sem rede), usadas pelo painel e testadas em `crm.test.ts`.
 * Nada aqui inventa número: tudo é calculado dos contatos, tarefas e propostas reais da conta.
 */
import type { LeadStatus } from './leadsApi'

export type Interest = 'low' | 'medium' | 'high'
export const INTEREST_LABELS: Record<Interest, string> = { low: 'Baixo', medium: 'Médio', high: 'Alto' }

export const LOST_REASONS = [
  'Sem resposta',
  'Comprou com outro corretor',
  'Fora do orçamento',
  'Desistiu da compra',
  'Imóvel não atendeu',
  'Contato inválido',
] as const

/** Etapas básicas (planos sem CRM, como o Start): o contato chega e é atendido. */
export const BASIC_STAGES: LeadStatus[] = ['new', 'contacted', 'converted', 'lost']

/** Campos de CRM do contato (migration 0018). Ausentes em bancos antigos. */
export interface CrmFields {
  tags?: string[] | null
  deal_value?: number | null
  interest?: Interest | null
  lost_reason?: string | null
  budget_min?: number | null
  budget_max?: number | null
  preferences?: string | null
  stage_changed_at?: string | null
  last_contact_at?: string | null
}

export interface LeadLike extends CrmFields {
  id: string
  name: string | null
  phone: string | null
  status: LeadStatus
  channel: string
  source: string | null
  created_at: string
  updated_at: string
}

const DAY = 86_400_000
const open = (s: LeadStatus) => s !== 'converted' && s !== 'lost'

/** Dias inteiros desde uma data (0 = hoje). */
export function daysSince(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((now - t) / DAY))
}

/** Desde quando o contato está na etapa atual (banco antigo: data de criação). */
export function stageSince(lead: LeadLike): string {
  return lead.stage_changed_at ?? lead.created_at
}

/** Último sinal de atendimento: contato registrado, mudança de etapa ou chegada. */
export function lastTouch(lead: LeadLike): string {
  const dates = [lead.last_contact_at, lead.stage_changed_at, lead.created_at].filter(Boolean) as string[]
  return dates.sort().at(-1) ?? lead.created_at
}

/**
 * Prazo sem atendimento antes de o contato entrar na lista "precisam de você":
 * novo = 1 dia; em atendimento/qualificado = 3 dias; etapas de visita em diante = 5 dias.
 */
export function followUpDueDays(status: LeadStatus): number {
  if (status === 'new') return 1
  if (status === 'contacted' || status === 'qualified') return 3
  return 5
}

export interface FollowUpItem<L extends LeadLike> {
  lead: L
  idleDays: number
  reason: 'new_unanswered' | 'idle'
}

/** Contatos em aberto sem atendimento há mais tempo que o prazo da etapa, sem lembrete futuro marcado. */
export function followUpQueue<L extends LeadLike>(
  leads: L[],
  scheduledLeadIds: Set<string> = new Set(),
  now = Date.now(),
): FollowUpItem<L>[] {
  return leads
    .filter((l) => open(l.status) && !scheduledLeadIds.has(l.id))
    .map((lead) => ({ lead, idleDays: daysSince(lastTouch(lead), now) ?? 0 }))
    .filter(({ lead, idleDays }) => idleDays >= followUpDueDays(lead.status))
    .map(({ lead, idleDays }) => ({ lead, idleDays, reason: lead.status === 'new' ? ('new_unanswered' as const) : ('idle' as const) }))
    .sort((a, b) => b.idleDays - a.idleDays)
}

/** Mensagens sugeridas (o corretor revisa e envia pelo próprio WhatsApp; nada é enviado sozinho). */
export function suggestedMessages(input: { firstName: string; from: string; property?: string | null; status: LeadStatus }): string[] {
  const hi = `Olá${input.firstName ? `, ${input.firstName}` : ''}! Aqui é ${input.from}.`
  const about = input.property ? ` sobre o imóvel ${input.property}` : ''
  if (input.status === 'new') {
    return [
      `${hi} Recebi seu contato${about}. Posso te ajudar agora? Qual o melhor horário para conversarmos?`,
      `${hi} Obrigado pelo interesse${about}! Me conta o que você procura (região, quartos e faixa de valor) que eu te envio as melhores opções.`,
    ]
  }
  if (input.status === 'visit_scheduled') {
    return [`${hi} Passando para confirmar nossa visita${about}. Continua de pé?`]
  }
  if (input.status === 'proposal' || input.status === 'negotiation') {
    return [
      `${hi} Conseguiu avaliar a proposta${about}? Fico à disposição para ajustar o que for preciso.`,
      `${hi} Tenho novidades sobre a negociação${about}. Podemos falar hoje?`,
    ]
  }
  return [
    `${hi} Ainda está procurando imóvel? Separei algumas opções novas que combinam com o que você me disse.`,
    `${hi} Faz um tempinho que não conversamos. Posso te ajudar em algo${about}?`,
  ]
}

// ---------------------------------------------------------------------------------------------
// Painel comercial
// ---------------------------------------------------------------------------------------------
export interface ProposalLike {
  lead_id: string
  amount: number
  status: 'open' | 'accepted' | 'rejected' | 'withdrawn'
  proposed_on: string
}
export interface TaskLike {
  lead_id: string | null
  kind: string
  due_at: string
  done_at: string | null
}
export interface EventLike {
  lead_id: string
  kind: string
  detail: Record<string, unknown>
  created_at: string
}

export interface CrmMetrics {
  total: number
  inPeriod: number
  openDeals: number
  won: number
  lost: number
  /** Ganhos ÷ (ganhos + perdidos) dos contatos que chegaram no período; null sem decisões. */
  conversionRate: number | null
  visitsScheduled: number
  proposalsOpen: number
  proposalsOpenValue: number
  /** Soma do valor do negócio dos contatos em aberto (só os que têm valor). */
  pipelineValue: number
  pipelineWithValue: number
  forgotten: number
  /** Horas até o primeiro atendimento (mediana), dos contatos do período que já foram atendidos. */
  medianFirstResponseHours: number | null
  bySource: { source: string; leads: number; won: number }[]
  byStage: { status: LeadStatus; count: number }[]
}

export function crmMetrics(input: {
  leads: LeadLike[]
  tasks: TaskLike[]
  proposals: ProposalLike[]
  events?: EventLike[]
  days: number
  now?: number
  sourceLabel?: (lead: LeadLike) => string
}): CrmMetrics {
  const now = input.now ?? Date.now()
  const since = now - input.days * DAY
  const inPeriod = input.leads.filter((l) => Date.parse(l.created_at) >= since)
  const won = inPeriod.filter((l) => l.status === 'converted').length
  const lost = inPeriod.filter((l) => l.status === 'lost').length
  const openLeads = input.leads.filter((l) => open(l.status))
  const valued = openLeads.filter((l) => typeof l.deal_value === 'number' && l.deal_value > 0)
  const openProposals = input.proposals.filter((p) => p.status === 'open')
  const scheduled = new Set(input.tasks.filter((t) => !t.done_at && t.lead_id && Date.parse(t.due_at) >= now - DAY).map((t) => t.lead_id!))

  // Primeiro atendimento: primeira mudança de etapa saindo de "novo" ou contato registrado.
  let medianFirstResponseHours: number | null = null
  if (input.events?.length) {
    const first = new Map<string, number>()
    for (const e of input.events) {
      const isResponse = e.kind === 'contact' || (e.kind === 'status' && e.detail?.from === 'new')
      if (!isResponse) continue
      const t = Date.parse(e.created_at)
      const prev = first.get(e.lead_id)
      if (prev === undefined || t < prev) first.set(e.lead_id, t)
    }
    const hours = inPeriod
      .map((l) => (first.has(l.id) ? (first.get(l.id)! - Date.parse(l.created_at)) / 3_600_000 : null))
      .filter((h): h is number => h !== null && h >= 0)
      .sort((a, b) => a - b)
    if (hours.length) {
      const mid = Math.floor(hours.length / 2)
      medianFirstResponseHours = hours.length % 2 ? hours[mid] : (hours[mid - 1] + hours[mid]) / 2
    }
  }

  const label = input.sourceLabel ?? ((l: LeadLike) => l.source ?? l.channel)
  const sources = new Map<string, { leads: number; won: number }>()
  for (const l of inPeriod) {
    const k = label(l)
    const row = sources.get(k) ?? { leads: 0, won: 0 }
    row.leads += 1
    if (l.status === 'converted') row.won += 1
    sources.set(k, row)
  }
  const stages = new Map<LeadStatus, number>()
  for (const l of openLeads) stages.set(l.status, (stages.get(l.status) ?? 0) + 1)

  return {
    total: input.leads.length,
    inPeriod: inPeriod.length,
    openDeals: openLeads.length,
    won,
    lost,
    conversionRate: won + lost > 0 ? won / (won + lost) : null,
    visitsScheduled: input.tasks.filter((t) => t.kind === 'visit' && !t.done_at && Date.parse(t.due_at) >= now - DAY).length,
    proposalsOpen: openProposals.length,
    proposalsOpenValue: openProposals.reduce((s, p) => s + Number(p.amount || 0), 0),
    pipelineValue: valued.reduce((s, l) => s + Number(l.deal_value), 0),
    pipelineWithValue: valued.length,
    forgotten: followUpQueue(input.leads, scheduled, now).length,
    medianFirstResponseHours,
    bySource: [...sources.entries()].map(([source, v]) => ({ source, ...v })).sort((a, b) => b.won - a.won || b.leads - a.leads),
    byStage: [...stages.entries()].map(([status, count]) => ({ status, count })),
  }
}

// ---------------------------------------------------------------------------------------------
// Importação por planilha (CSV)
// ---------------------------------------------------------------------------------------------
export interface ImportRow {
  name: string
  phone: string | null
  email: string | null
  tags: string[]
  notes: string | null
}

/** Separa um CSV (vírgula ou ponto e vírgula; aspas) em linhas e colunas. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, '')
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? ''
  const sep = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === sep) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++
      row.push(cell)
      if (row.some((v) => v.trim())) rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  row.push(cell)
  if (row.some((v) => v.trim())) rows.push(row)
  return rows
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

/** Telefone só com dígitos; tira o 55 de números brasileiros com DDI. Inválido → null. */
export function cleanPhone(raw: string | null | undefined): string | null {
  let d = (raw ?? '').replace(/\D/g, '')
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2)
  return d.length >= 8 && d.length <= 15 ? d : null
}

export interface ImportResult {
  rows: ImportRow[]
  skipped: { line: number; reason: string }[]
}

/** Lê a planilha: colunas por nome (nome, telefone/whatsapp/celular, e-mail, etiquetas, observações). */
export function rowsFromCsv(text: string, existing: { phone: string | null; email: string | null }[] = []): ImportResult {
  const [header, ...body] = parseCsv(text)
  if (!header) return { rows: [], skipped: [] }
  const h = header.map(norm)
  const col = (...names: string[]) => h.findIndex((c) => names.some((n) => c === n || c.startsWith(n)))
  const iName = col('nome', 'name', 'cliente')
  const iPhone = col('telefone', 'whatsapp', 'celular', 'fone', 'phone')
  const iEmail = col('e-mail', 'email')
  const iTags = col('etiqueta', 'tags', 'tag')
  const iNotes = col('observ', 'nota', 'notes', 'mensagem')
  const seenPhones = new Set(existing.map((e) => cleanPhone(e.phone)).filter(Boolean))
  const seenEmails = new Set(existing.map((e) => e.email?.toLowerCase()).filter(Boolean))
  const rows: ImportRow[] = []
  const skipped: ImportResult['skipped'] = []
  body.forEach((r, idx) => {
    const line = idx + 2
    const name = (iName >= 0 ? r[iName] : '')?.trim().slice(0, 120) ?? ''
    const phone = iPhone >= 0 ? cleanPhone(r[iPhone]) : null
    const rawEmail = (iEmail >= 0 ? r[iEmail] : '')?.trim().toLowerCase() ?? ''
    const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rawEmail) ? rawEmail : null
    if (name.length < 2 && !phone && !email) return skipped.push({ line, reason: 'Sem nome, telefone ou e-mail' })
    if (!phone && !email) return skipped.push({ line, reason: 'Sem telefone ou e-mail válido' })
    if ((phone && seenPhones.has(phone)) || (email && seenEmails.has(email)))
      return skipped.push({ line, reason: 'Já existe um contato com este telefone ou e-mail' })
    if (phone) seenPhones.add(phone)
    if (email) seenEmails.add(email)
    const tags = (iTags >= 0 ? r[iTags] : '')
      ?.split(/[,|/]/)
      .map((t) => t.trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 12) ?? []
    const notes = (iNotes >= 0 ? r[iNotes] : '')?.trim().slice(0, 2000) || null
    rows.push({ name: name || 'Sem nome', phone, email, tags, notes })
  })
  return { rows, skipped }
}

/** Normaliza etiquetas digitadas ("vip, investidor") como o banco guarda. */
export function parseTags(input: string): string[] {
  return [...new Set(input.split(',').map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 12)
}

/** "R$ 450 mil" / "R$ 1,2 mi" para valores grandes; reais com centavos para pequenos. */
export function compactBRL(value: number): string {
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (value >= 10_000) return `R$ ${Math.round(value / 1000).toLocaleString('pt-BR')} mil`
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
