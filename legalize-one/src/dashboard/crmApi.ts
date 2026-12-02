import { requireSupabase } from '@/lib/supabase'
import type { CrmFields, EventLike, ImportRow, ProposalLike } from './crm'
import type { Lead } from './leadsApi'
import { PanelError, friendlyDbError } from './propertiesApi'
import type { CrmTask } from './tasksApi'

/** Dados do CRM Essencial (migrations 0014 e 0018). Quem vê/altera o quê: políticas do banco (RLS). */

export const CRM_COLUMNS = 'tags, deal_value, interest, lost_reason, budget_min, budget_max, preferences, stage_changed_at, last_contact_at'

function fail(error: { code?: string; message?: string }): never {
  if (/plan_feature_unavailable:crm/.test(error.message ?? '')) throw new PanelError('Esta etapa do funil faz parte dos planos com CRM.')
  if (/leads_crm_fields_check/.test(error.message ?? ''))
    throw new PanelError('Confira os valores: faixa de investimento (mínimo menor que o máximo) e etiquetas de até 30 letras.')
  throw new PanelError(friendlyDbError(error))
}

export type CrmPatch = Partial<Pick<CrmFields, 'tags' | 'deal_value' | 'interest' | 'lost_reason' | 'budget_min' | 'budget_max' | 'preferences'>>

export async function getCrmFields(leadId: string): Promise<CrmFields> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.from('leads').select(CRM_COLUMNS).eq('id', leadId).maybeSingle()
  if (error) fail(error)
  return (data ?? {}) as CrmFields
}

export async function listCrmFields(tenantId: string): Promise<Map<string, CrmFields>> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.from('leads').select(`id, ${CRM_COLUMNS}`).eq('tenant_id', tenantId).limit(1000)
  if (error) fail(error)
  return new Map((data ?? []).map((r) => [r.id as string, r as CrmFields]))
}

export async function updateCrmFields(tenantId: string, leadId: string, patch: CrmPatch): Promise<CrmFields> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.from('leads').update(patch).eq('tenant_id', tenantId).eq('id', leadId).select(CRM_COLUMNS)
  if (error) fail(error)
  if (!data?.length) throw new PanelError('Você não tem permissão para alterar este contato.')
  return data[0] as CrmFields
}

/** Follow-up assistido: registra que o corretor falou com o contato (nada é enviado pelo sistema). */
export async function registerContact(leadId: string, channel: 'whatsapp' | 'call' | 'email' | 'visit' | 'other', note?: string) {
  const supabase = await requireSupabase()
  const { error } = await supabase.rpc('register_lead_contact', { p_lead_id: leadId, p_channel: channel, p_note: note?.trim() || null })
  if (error) fail(error)
}

export interface Proposal extends ProposalLike {
  id: string
  property_id: string | null
  terms: string | null
}

export async function listProposals(tenantId: string, leadId?: string): Promise<Proposal[]> {
  const supabase = await requireSupabase()
  let query = supabase
    .from('proposals')
    .select('id, lead_id, property_id, amount, terms, status, proposed_on')
    .eq('tenant_id', tenantId)
    .order('proposed_on', { ascending: false })
    .limit(500)
  if (leadId) query = query.eq('lead_id', leadId)
  const { data, error } = await query
  if (error) fail(error)
  return (data ?? []).map((p) => ({ ...p, amount: Number(p.amount) })) as Proposal[]
}

export async function createProposal(tenantId: string, input: { lead_id: string; amount: number; property_id?: string | null; terms?: string | null }) {
  if (!(input.amount > 0)) throw new PanelError('Informe o valor da proposta.')
  const supabase = await requireSupabase()
  const { error } = await supabase.from('proposals').insert({ ...input, tenant_id: tenantId })
  if (error) fail(error)
}

export async function setProposalStatus(tenantId: string, id: string, status: Proposal['status']) {
  const supabase = await requireSupabase()
  const { error } = await supabase.from('proposals').update({ status }).eq('tenant_id', tenantId).eq('id', id)
  if (error) fail(error)
}

export async function listLeadTasks(tenantId: string, leadId: string): Promise<CrmTask[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('crm_tasks')
    .select('id, tenant_id, lead_id, property_id, kind, title, notes, due_at, done_at')
    .eq('tenant_id', tenantId)
    .eq('lead_id', leadId)
    .order('due_at', { ascending: false })
    .limit(100)
  if (error) fail(error)
  return (data ?? []) as CrmTask[]
}

export async function listAllTasks(tenantId: string, sinceIso: string): Promise<CrmTask[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('crm_tasks')
    .select('id, tenant_id, lead_id, property_id, kind, title, notes, due_at, done_at')
    .eq('tenant_id', tenantId)
    .gte('due_at', sinceIso)
    .limit(1000)
  if (error) fail(error)
  return (data ?? []) as CrmTask[]
}

export interface LeadEvent extends EventLike {
  id: number
}

export async function listLeadEvents(tenantId: string, leadId?: string, sinceIso?: string): Promise<LeadEvent[]> {
  const supabase = await requireSupabase()
  let query = supabase
    .from('lead_events')
    .select('id, lead_id, kind, detail, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(leadId ? 100 : 2000)
  if (leadId) query = query.eq('lead_id', leadId)
  if (sinceIso) query = query.gte('created_at', sinceIso)
  const { data, error } = await query
  if (error) fail(error)
  return (data ?? []) as LeadEvent[]
}

/** Possíveis duplicados: mesmo telefone ou e-mail na conta. */
export async function findDuplicates(tenantId: string, phone: string | null, email: string | null): Promise<Pick<Lead, 'id' | 'name' | 'status'>[]> {
  if (!phone && !email) return []
  const supabase = await requireSupabase()
  const filters = [phone ? `phone.eq.${phone}` : null, email ? `email.eq.${email}` : null].filter(Boolean).join(',')
  const { data, error } = await supabase.from('leads').select('id, name, status').eq('tenant_id', tenantId).or(filters).limit(5)
  if (error) return []
  return (data ?? []) as Pick<Lead, 'id' | 'name' | 'status'>[]
}

/** Importa contatos de uma planilha, em lotes (a etapa entra como "Novo contato"). */
export async function importLeads(tenantId: string, rows: ImportRow[], withCrmFields: boolean): Promise<number> {
  const supabase = await requireSupabase()
  let done = 0
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200).map((r) => ({
      tenant_id: tenantId,
      name: r.name,
      phone: r.phone,
      email: r.email,
      message: r.notes,
      channel: 'form',
      source: 'importacao',
      ...(withCrmFields && r.tags.length ? { tags: r.tags } : {}),
    }))
    const { error } = await supabase.from('leads').insert(batch)
    if (error) {
      if (done) throw new PanelError(`${done} contatos importados; o restante falhou: ${friendlyDbError(error)}`)
      fail(error)
    }
    done += batch.length
  }
  return done
}
