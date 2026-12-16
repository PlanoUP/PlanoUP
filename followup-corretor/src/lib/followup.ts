import type { DbStatus, Lead, Outcome, ScriptStage, Stage, Temperature } from '../data/types.ts'

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: 'novo', label: 'Novo', hint: 'Ainda não conversou' },
  { id: 'contato', label: 'Em contato', hint: 'Conversa começou' },
  { id: 'visita', label: 'Visita', hint: 'Visita marcada ou feita' },
  { id: 'proposta', label: 'Proposta', hint: 'Proposta enviada' },
  { id: 'negociacao', label: 'Negociação', hint: 'Ajustando valores e prazos' },
  { id: 'fechado', label: 'Fechado', hint: 'Negócio fechado' },
  { id: 'frio', label: 'Frio', hint: 'Parou de responder ou desistiu' },
]
export const STAGE_LABEL: Record<Stage, string> = Object.fromEntries(STAGES.map((s) => [s.id, s.label])) as Record<Stage, string>

const FROM_DB: Record<DbStatus, Stage> = {
  new: 'novo',
  contacted: 'contato',
  qualified: 'contato',
  visit_scheduled: 'visita',
  proposal: 'proposta',
  negotiation: 'negociacao',
  converted: 'fechado',
  lost: 'frio',
}
const TO_DB: Record<Stage, DbStatus> = {
  novo: 'new',
  contato: 'contacted',
  visita: 'visit_scheduled',
  proposta: 'proposal',
  negociacao: 'negotiation',
  fechado: 'converted',
  frio: 'lost',
}
export const stageFromDb = (s: string): Stage => FROM_DB[s as DbStatus] ?? 'novo'
export const stageToDb = (s: Stage): DbStatus => TO_DB[s]

export const TEMPERATURES: { id: Temperature; label: string }[] = [
  { id: 'quente', label: 'Quente' },
  { id: 'morno', label: 'Morno' },
  { id: 'frio', label: 'Frio' },
]
const TEMP_FROM_DB: Record<string, Temperature> = { high: 'quente', medium: 'morno', low: 'frio' }
const TEMP_TO_DB: Record<Temperature, string> = { quente: 'high', morno: 'medium', frio: 'low' }
export const tempFromDb = (v: string | null): Temperature | null => (v ? (TEMP_FROM_DB[v] ?? null) : null)
export const tempToDb = (v: Temperature | null): string | null => (v ? TEMP_TO_DB[v] : null)

export const OUTCOMES: { id: Outcome; label: string; done: string }[] = [
  { id: 'replied', label: 'Respondeu', done: 'Respondeu' },
  { id: 'no_answer', label: 'Não respondeu', done: 'Não respondeu' },
  { id: 'visit', label: 'Visita marcada', done: 'Visita marcada' },
  { id: 'cold', label: 'Esfriou', done: 'Esfriou' },
  { id: 'closed', label: 'Fechou', done: 'Fechou negócio' },
]
export const OUTCOME_LABEL: Record<Outcome, string> = Object.fromEntries(OUTCOMES.map((o) => [o.id, o.done])) as Record<Outcome, string>

/** Mesma regra do banco (followup_register_outcome): etapa nova e próximo contato padrão. */
export function applyOutcome(
  lead: Pick<Lead, 'stage' | 'temperature'>,
  outcome: Outcome,
  now: Date,
  next: string | null = null,
): { stage: Stage; temperature: Temperature | null; nextAt: string | null } {
  const plus = (days: number) => next ?? new Date(now.getTime() + days * 864e5).toISOString()
  switch (outcome) {
    case 'replied':
      return { stage: lead.stage === 'novo' || lead.stage === 'frio' ? 'contato' : lead.stage, temperature: lead.temperature, nextAt: plus(2) }
    case 'no_answer':
      return { stage: lead.stage === 'novo' ? 'contato' : lead.stage, temperature: lead.temperature, nextAt: plus(1) }
    case 'visit':
      return { stage: 'visita', temperature: lead.temperature, nextAt: plus(1) }
    case 'cold':
      return { stage: 'frio', temperature: 'frio', nextAt: plus(30) }
    case 'closed':
      return { stage: 'fechado', temperature: lead.temperature, nextAt: null }
  }
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export type Bucket = 'atrasado' | 'hoje' | 'novo'

/**
 * Fila de hoje: atrasados (venceu antes de hoje), de hoje e contatos novos sem data.
 * Fechados ficam de fora. Ordem: atrasados primeiro, depois quentes, depois o horário.
 */
export function todayQueue(leads: Lead[], now: Date): { lead: Lead; bucket: Bucket }[] {
  const today = startOfDay(now).getTime()
  const tomorrow = today + 864e5
  const items: { lead: Lead; bucket: Bucket }[] = []
  for (const lead of leads) {
    if (lead.stage === 'fechado') continue
    if (lead.nextAt) {
      const t = new Date(lead.nextAt).getTime()
      if (t < today) items.push({ lead, bucket: 'atrasado' })
      else if (t < tomorrow) items.push({ lead, bucket: 'hoje' })
    } else if (lead.stage === 'novo') {
      items.push({ lead, bucket: 'novo' })
    }
  }
  const rank: Record<Bucket, number> = { atrasado: 0, hoje: 1, novo: 2 }
  const heat = (l: Lead) => (l.temperature === 'quente' ? 0 : l.temperature === 'morno' ? 1 : 2)
  return items.sort(
    (a, b) =>
      rank[a.bucket] - rank[b.bucket] ||
      heat(a.lead) - heat(b.lead) ||
      (a.lead.nextAt ?? a.lead.createdAt).localeCompare(b.lead.nextAt ?? b.lead.createdAt),
  )
}

/** Próximos dias (amanhã em diante), para a agenda da semana. */
export function upcoming(leads: Lead[], now: Date, days = 7): Lead[] {
  const tomorrow = startOfDay(now).getTime() + 864e5
  const until = tomorrow + days * 864e5
  return leads
    .filter((l) => l.stage !== 'fechado' && l.nextAt && new Date(l.nextAt).getTime() >= tomorrow && new Date(l.nextAt).getTime() < until)
    .sort((a, b) => (a.nextAt ?? '').localeCompare(b.nextAt ?? ''))
}

export const SCRIPT_STAGES: { id: ScriptStage; label: string }[] = [
  { id: 'first_contact', label: 'Primeiro contato' },
  { id: 'follow_up', label: 'Retorno' },
  { id: 'visit', label: 'Visita' },
  { id: 'post_visit', label: 'Pós-visita' },
  { id: 'proposal', label: 'Proposta' },
  { id: 'objection', label: 'Objeções' },
  { id: 'closing', label: 'Fechamento' },
  { id: 'reactivation', label: 'Reativação' },
  { id: 'post_sale', label: 'Pós-venda e indicação' },
]

/** Qual grupo de scripts sugerir para a etapa do contato. */
export function suggestedScriptStage(lead: Pick<Lead, 'stage' | 'lastContactAt'>, now: Date): ScriptStage {
  switch (lead.stage) {
    case 'novo':
      return 'first_contact'
    case 'contato':
      return 'follow_up'
    case 'visita':
      return lead.lastContactAt ? 'post_visit' : 'visit'
    case 'proposta':
      return 'proposal'
    case 'negociacao':
      return 'closing'
    case 'fechado':
      return 'post_sale'
    case 'frio': {
      void now
      return 'reactivation'
    }
  }
}

/** Troca [nome], [imóvel] e [corretor] pelo texto real. [nome] usa só o primeiro nome. */
export function fillScript(body: string, vars: { name?: string | null; property?: string | null; broker?: string | null; site?: string | null }): string {
  const first = (vars.name ?? '').trim().split(/\s+/)[0] ?? ''
  return body
    .replace(/\[nome\]/gi, first || 'tudo bem')
    .replace(/\[im[oó]vel\]/gi, vars.property?.trim() || 'que conversamos')
    .replace(/\[corretor\]/gi, vars.broker?.trim().split(/\s+/)[0] || '')
    .replace(/\[site\]/gi, vars.site?.trim() || '')
    .replace(/[ \t]+\n/g, '\n')
    .trim()
}

/** Só dígitos; número brasileiro sem DDI ganha 55. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 13) return null
  return digits
}
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '')
  return d.length === 10 || d.length === 11 ? `55${d}` : d
}
export function waLink(phone: string, text: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`
}
export function formatPhone(phone: string | null): string {
  if (!phone) return ''
  let d = phone.replace(/\D/g, '')
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2)
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return phone
}

export function brl(value: number | null): string {
  if (value == null) return ''
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: value % 1 ? 2 : 0 })
}
/** R$ 705 mil, R$ 1,2 mi: para números grandes em pouco espaço. */
export function brlShort(value: number): string {
  if (value >= 1e6) return `R$ ${(value / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (value >= 1e4) return `R$ ${Math.round(value / 1e3).toLocaleString('pt-BR')} mil`
  return brl(value)
}
/** "250.000,00", "250000" ou "250 mil" viram número; vazio vira null. */
export function parseMoney(value: string): number | null {
  const v = value.trim().toLowerCase()
  if (!v) return null
  const mil = /mil\b/.test(v)
  const clean = v.replace(/[^\d,]/g, '').replace(',', '.')
  if (!clean) return null
  const n = Number(clean)
  if (!Number.isFinite(n)) return null
  return mil ? n * 1000 : n
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
/** "hoje", "amanhã", "ontem", "há 3 dias", "sexta", "12/01". */
export function relativeDay(iso: string, now: Date): string {
  const d = startOfDay(new Date(iso)).getTime()
  const t = startOfDay(now).getTime()
  const diff = Math.round((d - t) / 864e5)
  if (diff === 0) return 'hoje'
  if (diff === 1) return 'amanhã'
  if (diff === -1) return 'ontem'
  if (diff < 0) return `há ${-diff} dias`
  if (diff < 7) return WEEKDAYS[new Date(iso).getDay()]
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

/** Valor de input type="date" (aaaa-mm-dd) no fuso local → ISO às 9h. */
export function dateInputToIso(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 9, 0, 0).toISOString()
}
export function isoToDateInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** CSV que abre certo no Excel brasileiro: separador ";", BOM e aspas quando preciso. */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    if (v == null) return ''
    const s = typeof v === 'number' ? String(v).replace('.', ',') : v
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
}

export const PROPERTY_TYPES: { id: string; label: string }[] = [
  { id: 'casa', label: 'Casa' },
  { id: 'casa-condominio', label: 'Casa em condomínio' },
  { id: 'apartamento', label: 'Apartamento' },
  { id: 'terreno', label: 'Terreno' },
  { id: 'cobertura', label: 'Cobertura' },
  { id: 'sala-comercial', label: 'Sala comercial' },
  { id: 'loja', label: 'Loja' },
  { id: 'galpao', label: 'Galpão' },
  { id: 'rural', label: 'Chácara, sítio ou fazenda' },
]
export const TYPE_LABEL: Record<string, string> = Object.fromEntries(PROPERTY_TYPES.map((t) => [t.id, t.label]))
export const PROPERTY_STATES = [
  { id: 'disponivel', label: 'Disponível' },
  { id: 'reservado', label: 'Reservado' },
  { id: 'vendido', label: 'Vendido' },
] as const
